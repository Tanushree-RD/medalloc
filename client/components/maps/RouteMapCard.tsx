'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, MapPin, Navigation, Route } from 'lucide-react';
import { Hospital, RouteMetrics } from '@/lib/types';
import { getRoute } from '@/lib/api';
import { useMedAlloc } from '@/context/MedAllocContext';

interface RouteMapCardProps {
  originHospital?: Hospital;
  destinationHospital?: Hospital;
  fallbackDistanceKm?: number;
  fallbackEtaMins?: number;
}

export function RouteMapCard({
  originHospital,
  destinationHospital,
  fallbackDistanceKm = 0,
  fallbackEtaMins,
}: RouteMapCardProps) {
  const { backendConnected } = useMedAlloc();
  const [route, setRoute] = useState<RouteMetrics | null>(null);
  const [loading, setLoading] = useState(false);

  const googleMapsPublicKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!originHospital || !destinationHospital) return;
    if (!backendConnected) {
      setRoute(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    getRoute(originHospital.id, destinationHospital.id)
      .then((res) => {
        if (!cancelled) {
          setRoute({
            distanceKm: res.distanceKm,
            travelTimeMins: res.travelTimeMins,
            source: res.source,
            polyline: res.polyline || [],
            steps: res.steps || [],
          });
        }
      })
      .catch(() => {
        if (!cancelled) setRoute(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [originHospital, destinationHospital, backendConnected]);

  if (!destinationHospital) return null;

  const origin = originHospital || destinationHospital;
  const distKm = route?.distanceKm ?? fallbackDistanceKm;
  const etaMins = route?.travelTimeMins ?? fallbackEtaMins ?? Math.max(2, Math.round(distKm * 1.5 + 3));
  const sourceLabel =
    route?.source === 'google-maps-live'
      ? 'Google Maps Live Traffic'
      : route?.source === 'osrm-live'
      ? 'OSRM Road Routing'
      : 'Estimated Road Route';

  const formatPlaceQuery = (h: Hospital) =>
    `${h.name.replace(/\s*\(.*?\)\s*/g, ' ').trim()}, ${h.location}, Karnataka`;

  const gmapsExternalUrl =
    origin.id === destinationHospital.id
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formatPlaceQuery(destinationHospital))}`
      : `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
          formatPlaceQuery(origin)
        )}&destination=${encodeURIComponent(formatPlaceQuery(destinationHospital))}&travelmode=driving`;

  // Normalize polyline coordinates into SVG space (420 x 150)
  const rawPoints =
    route?.polyline && route.polyline.length >= 2
      ? route.polyline
      : [
          [origin.latitude || 12.87, origin.longitude || 74.85],
          [
            ((origin.latitude || 12.87) + (destinationHospital.latitude || 12.87)) / 2 + 0.004,
            ((origin.longitude || 74.85) + (destinationHospital.longitude || 74.85)) / 2 - 0.004,
          ],
          [destinationHospital.latitude || 12.87, destinationHospital.longitude || 74.85],
        ];

  const lats = rawPoints.map((p) => p[0]);
  const lngs = rawPoints.map((p) => p[1]);
  const minLat = Math.min(...lats) - 0.008;
  const maxLat = Math.max(...lats) + 0.008;
  const minLng = Math.min(...lngs) - 0.008;
  const maxLng = Math.max(...lngs) + 0.008;

  const toSvg = (lat: number, lng: number) => {
    const x = 40 + ((lng - minLng) / Math.max(0.001, maxLng - minLng)) * 340;
    const y = 125 - ((lat - minLat) / Math.max(0.001, maxLat - minLat)) * 100;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  };

  const svgPolyline = rawPoints.map(([lat, lng]) => toSvg(lat, lng)).join(' ');
  const startCoord = toSvg(rawPoints[0][0], rawPoints[0][1]).split(',');
  const endCoord = toSvg(
    rawPoints[rawPoints.length - 1][0],
    rawPoints[rawPoints.length - 1][1]
  ).split(',');

  return (
    <div className="rounded-2xl border border-black/[0.06] bg-slate-50/70 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Route className="h-4 w-4 text-emerald-600" />
          <span className="text-xs font-semibold text-slate-900">
            Live Road Route · {distKm} km · {etaMins} mins
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white border border-black/[0.06] text-slate-600">
            {loading ? 'Calculating...' : sourceLabel}
          </span>
          <a
            href={gmapsExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline"
          >
            Google Maps
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {googleMapsPublicKey ? (
        <div className="rounded-xl overflow-hidden border border-black/[0.06] bg-white h-48">
          <iframe
            title="Live Hospital Route"
            className="w-full h-full border-0"
            loading="lazy"
            src={`https://www.google.com/maps/embed/v1/directions?key=${encodeURIComponent(
              googleMapsPublicKey
            )}&origin=${encodeURIComponent(formatPlaceQuery(origin))}&destination=${encodeURIComponent(
              formatPlaceQuery(destinationHospital)
            )}&mode=driving`}
          />
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-black/[0.05] p-3">
          <svg viewBox="0 0 420 150" className="w-full max-h-40">
            <defs>
              <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#f1f5f9" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="420" height="150" fill="url(#grid)" rx="12" />
            <polyline
              fill="none"
              stroke="#10b981"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={svgPolyline}
            />
            <circle cx={startCoord[0]} cy={startCoord[1]} r="7" fill="#0f172a" />
            <text
              x={startCoord[0]}
              y={Number(startCoord[1]) + 18}
              textAnchor="middle"
              fill="#475569"
              className="text-[9px] font-medium"
            >
              {origin.shortName || 'Origin'}
            </text>
            <circle cx={endCoord[0]} cy={endCoord[1]} r="8" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
            <text
              x={endCoord[0]}
              y={Number(endCoord[1]) - 12}
              textAnchor="middle"
              fill="#065f46"
              className="text-[9px] font-semibold"
            >
              {destinationHospital.shortName || destinationHospital.name}
            </text>
          </svg>
        </div>
      )}

      {route?.steps && route.steps.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {route.steps.slice(0, 3).map((step, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 text-[10px] text-slate-600 bg-white border border-black/[0.05] px-2.5 py-1 rounded-full"
            >
              <Navigation className="h-2.5 w-2.5 text-emerald-600" />
              {step}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span className="flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          {origin.location} → {destinationHospital.location}
        </span>
        <span>Road corridor estimate</span>
      </div>
    </div>
  );
}
