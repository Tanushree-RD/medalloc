const { hospitals, requests } = require('../utils/dataStore');

/**
 * Three-hour dispatch windows used to plot the 24-hour triage trend.
 */
const TREND_WINDOWS = ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'];

/**
 * Extracts the numeric minute value out of a formatted response time string.
 * @param {string} value e.g. "12 mins" / "N/A"
 * @returns {number|null} Parsed minutes, or null when not measurable
 */
function parseMinutes(value) {
  if (typeof value !== 'string') return null;
  const match = value.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  return parseFloat(match[1]);
}

/**
 * Controller providing live Recharts-compatible analytics data.
 * Every series is derived from the Karnataka facility register and the live
 * request ledger — no synthetic chart data is used.
 */
function getAnalytics(req, res) {
  try {
    let totalBlood = 0;
    let totalBeds = 0;
    let totalOxygen = 0;
    let totalVentilators = 0;
    let totalMeds = 0;
    let totalCapacity = 0;
    let totalOccupied = 0;

    const hospitalCapacity = hospitals.map((h) => {
      const capacity = h.icuBeds.total;
      const occupied = h.icuBeds.occupied;
      const available = h.icuBeds.available;

      totalCapacity += capacity;
      totalOccupied += occupied;
      totalBeds += available;

      if (h.bloodAvailability) {
        Object.values(h.bloodAvailability).forEach((v) => {
          totalBlood += v;
        });
      }
      if (h.equipment) {
        totalOxygen += h.equipment.oxygenCylinders || 0;
        totalVentilators += h.equipment.ventilators || 0;
      }
      if (h.medicines) {
        h.medicines.forEach((m) => {
          totalMeds += m.stock;
        });
      }

      return {
        name: h.shortName || h.name,
        capacity,
        occupied,
        available,
        icuUtilization: Math.round((occupied / (capacity || 1)) * 100)
      };
    });

    const resourceDistribution = [
      { name: 'Blood Units', value: totalBlood, color: '#2563eb', unit: 'units' },
      { name: 'ICU Beds', value: totalBeds, color: '#10b981', unit: 'beds' },
      { name: 'Oxygen 50L', value: totalOxygen, color: '#06b6d4', unit: 'cylinders' },
      { name: 'Ventilators', value: totalVentilators, color: '#8b5cf6', unit: 'units' },
      { name: 'Emergency Meds', value: totalMeds, color: '#f59e0b', unit: 'packs' }
    ];

    // Build the 24-hour triage trend from the timestamps of live requests
    const trendBuckets = TREND_WINDOWS.map((time) => ({
      time,
      requests: 0,
      allocated: 0,
      pending: 0
    }));

    requests.forEach((r) => {
      const requestDate = new Date(r.timestamp);
      if (Number.isNaN(requestDate.getTime())) return;

      const bucketIndex = Math.min(
        trendBuckets.length - 1,
        Math.floor(requestDate.getHours() / 3)
      );
      const bucket = trendBuckets[bucketIndex];

      bucket.requests += 1;
      if (r.allocationStatus === 'Allocated' || r.allocationStatus === 'Completed') {
        bucket.allocated += 1;
      } else if (r.allocationStatus === 'Pending' || r.allocationStatus === 'Processing') {
        bucket.pending += 1;
      }
    });

    const peakBucket = trendBuckets.reduce(
      (peak, bucket) => (bucket.requests > peak.requests ? bucket : peak),
      trendBuckets[0]
    );

    const successfulAllocations = requests.filter(
      (r) => r.allocationStatus === 'Allocated' || r.allocationStatus === 'Completed'
    ).length;
    const failedAllocations = requests.filter((r) => r.allocationStatus === 'Failed').length;
    const resolvedAllocations = successfulAllocations + failedAllocations;

    const responseTimes = requests
      .map((r) => parseMinutes(r.estimatedResponseTime))
      .filter((m) => typeof m === 'number');
    const avgResponseMinutes = responseTimes.length
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        resourceDistribution,
        dailyAllocationTrend: trendBuckets,
        hospitalCapacity,
        kpis: {
          peakHour: `${peakBucket.time} (${peakBucket.requests})`,
          matchingAccuracy: resolvedAllocations
            ? `${((successfulAllocations / resolvedAllocations) * 100).toFixed(1)}%`
            : '0.0%',
          avgResponseTime: `${avgResponseMinutes.toFixed(1)} mins`,
          totalCapacity,
          occupancyRate: `${totalCapacity ? ((totalOccupied / totalCapacity) * 100).toFixed(1) : '0.0'}%`
        }
      }
    });
  } catch (error) {
    console.error('[AnalyticsController] Error generating analytics:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve analytics data'
    });
  }
}

module.exports = {
  getAnalytics
};
