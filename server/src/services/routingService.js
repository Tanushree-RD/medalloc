/**
 * Live Road Routing Service
 *
 * Uses Google Maps Distance Matrix / Directions API when GOOGLE_MAPS_API_KEY is configured.
 * Falls back cleanly to OSRM public routing or road-factor Haversine estimation when offline
 * or when no API key is provided.
 */

const routeCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function estimateFallbackRoute(origin, destination) {
  if (origin.id === destination.id) {
    return {
      distanceKm: 0,
      travelTimeMins: 2,
      source: 'local-hub',
      polyline: [[origin.latitude, origin.longitude]],
      steps: ['On-site dispatch at facility']
    };
  }

  const straightKm = haversineKm(
    origin.latitude,
    origin.longitude,
    destination.latitude,
    destination.longitude
  );
  // Urban road winding factor ~1.35x and ~28 km/h average emergency transit speed
  const roadKm = Math.max(1, Math.round(straightKm * 1.35 * 10) / 10);
  const travelTimeMins = Math.max(3, Math.round((roadKm / 28) * 60 + 2));

  return {
    distanceKm: roadKm,
    travelTimeMins,
    source: 'road-estimate',
    polyline: [
      [origin.latitude, origin.longitude],
      [(origin.latitude + destination.latitude) / 2 + 0.002, (origin.longitude + destination.longitude) / 2 - 0.002],
      [destination.latitude, destination.longitude]
    ],
    steps: [
      `Depart ${origin.shortName || origin.name}`,
      `Proceed along Mangaluru emergency corridor (~${roadKm} km)`,
      `Arrive at ${destination.shortName || destination.name}`
    ]
  };
}

function decodeGooglePolyline(encoded) {
  if (!encoded) return [];
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const dlat = (result & 1) ? ~(result >> 1) : (result >> 1);
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    const dlng = (result & 1) ? ~(result >> 1) : (result >> 1);
    lng += dlng;

    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

async function fetchGoogleRoute(origin, destination, apiKey) {
  const originCoord = `${origin.latitude},${origin.longitude}`;
  const destCoord = `${destination.latitude},${destination.longitude}`;
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(originCoord)}&destination=${encodeURIComponent(destCoord)}&mode=driving&departure_time=now&key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
  if (!res.ok) throw new Error(`Google Directions HTTP ${res.status}`);
  const data = await res.json();
  if (data.status !== 'OK' || !data.routes || !data.routes.length) {
    throw new Error(`Google Directions status: ${data.status}`);
  }

  const leg = data.routes[0].legs[0];
  const distanceKm = Math.round((leg.distance.value / 1000) * 10) / 10;
  const durationSeconds = leg.duration_in_traffic ? leg.duration_in_traffic.value : leg.duration.value;
  const travelTimeMins = Math.max(2, Math.round(durationSeconds / 60));
  const polyline = decodeGooglePolyline(data.routes[0].overview_polyline?.points);
  const steps = (leg.steps || []).slice(0, 6).map((s) =>
    String(s.html_instructions || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  );

  return {
    distanceKm,
    travelTimeMins,
    source: 'google-maps-live',
    polyline,
    steps
  };
}

async function fetchOsrmRoute(origin, destination) {
  const url = `https://router.project-osrm.org/route/v1/driving/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}?overview=full&geometries=geojson&steps=true`;
  const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
  const data = await res.json();
  if (data.code !== 'Ok' || !data.routes || !data.routes.length) {
    throw new Error(`OSRM code: ${data.code}`);
  }
  const route = data.routes[0];
  const distanceKm = Math.round((route.distance / 1000) * 10) / 10;
  const travelTimeMins = Math.max(2, Math.round(route.duration / 60));
  const polyline = (route.geometry?.coordinates || []).map(([lng, lat]) => [lat, lng]);
  const steps = (route.legs?.[0]?.steps || [])
    .slice(0, 6)
    .map((s) => s.name ? `Via ${s.name} (${Math.round(s.distance)} m)` : `${s.maneuver?.type || 'Proceed'}`);

  return {
    distanceKm,
    travelTimeMins,
    source: 'osrm-live',
    polyline,
    steps
  };
}

async function getRouteMetrics(origin, destination) {
  if (!origin || !destination) return null;
  if (origin.id === destination.id) {
    return estimateFallbackRoute(origin, destination);
  }

  const cacheKey = `${origin.id}->${destination.id}`;
  const cached = routeCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.value;
  }

  const googleKey = process.env.GOOGLE_MAPS_API_KEY;
  let result = null;

  if (googleKey && googleKey.trim().length > 0) {
    try {
      result = await fetchGoogleRoute(origin, destination, googleKey.trim());
    } catch (err) {
      console.warn('[RoutingService] Google Maps fallback triggered:', err.message);
    }
  }

  if (!result && process.env.NODE_ENV !== 'test') {
    try {
      result = await fetchOsrmRoute(origin, destination);
    } catch {
      // Fall back to deterministic local estimate below
    }
  }

  if (!result) {
    result = estimateFallbackRoute(origin, destination);
  }

  routeCache.set(cacheKey, { ts: Date.now(), value: result });
  return result;
}

async function getNetworkTravelMatrix(origin, hospitals) {
  const entries = await Promise.all(
    hospitals.map(async (dest) => {
      const metrics = await getRouteMetrics(origin, dest);
      return {
        hospitalId: dest.id,
        hospitalName: dest.name,
        shortName: dest.shortName || dest.name,
        ...metrics
      };
    })
  );
  return entries.sort((a, b) => a.travelTimeMins - b.travelTimeMins);
}

function getRoutingStatus() {
  const hasGoogleKey = Boolean(process.env.GOOGLE_MAPS_API_KEY && process.env.GOOGLE_MAPS_API_KEY.trim());
  return {
    googleMapsConfigured: hasGoogleKey,
    provider: hasGoogleKey ? 'Google Maps Directions & Traffic' : 'OSRM / Road-Graph Estimate',
    cachedRoutes: routeCache.size
  };
}

module.exports = {
  getRouteMetrics,
  getNetworkTravelMatrix,
  getRoutingStatus,
  haversineKm
};
