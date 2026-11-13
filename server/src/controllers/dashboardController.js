const { hospitals, inventory, requests } = require('../utils/dataStore');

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
 * Controller providing aggregated real-time dashboard KPIs.
 * Every metric below is derived from the live Karnataka network dataset.
 */
function getDashboardStats(req, res) {
  try {
    const activeRequests = requests.filter(
      (r) => r.allocationStatus !== 'Cancelled' && r.allocationStatus !== 'Completed'
    ).length;
    const criticalRequests = requests.filter(
      (r) => r.priority === 'Critical' && r.allocationStatus !== 'Cancelled'
    ).length;
    const successfulAllocations = requests.filter(
      (r) => r.allocationStatus === 'Allocated' || r.allocationStatus === 'Completed'
    ).length;
    const failedAllocations = requests.filter((r) => r.allocationStatus === 'Failed').length;
    const resolvedAllocations = successfulAllocations + failedAllocations;

    // Calculate inventory metrics straight from the facility register
    let bloodUnits = 0;
    let universalDonorUnits = 0;
    let icuBeds = 0;
    let totalIcuBeds = 0;
    let medicineStock = 0;

    hospitals.forEach((h) => {
      icuBeds += h.icuBeds ? h.icuBeds.available : 0;
      totalIcuBeds += h.icuBeds ? h.icuBeds.total : 0;
      if (h.bloodAvailability) {
        Object.entries(h.bloodAvailability).forEach(([group, units]) => {
          bloodUnits += units;
          if (group === 'O-' || group === 'O+') universalDonorUnits += units;
        });
      }
      if (h.medicines) {
        h.medicines.forEach((m) => {
          medicineStock += m.stock;
        });
      }
    });

    const adequateLines = inventory.filter((i) => i.status === 'Adequate').length;
    const matchingAccuracy = resolvedAllocations
      ? (successfulAllocations / resolvedAllocations) * 100
      : 0;

    const responseTimes = requests
      .map((r) => parseMinutes(r.estimatedResponseTime))
      .filter((m) => typeof m === 'number');
    const avgResponseMinutes = responseTimes.length
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
      : 0;
    const avgResponseTime = `${avgResponseMinutes.toFixed(1)} mins`;

    const icuAvailabilityPct = totalIcuBeds ? (icuBeds / totalIcuBeds) * 100 : 0;

    const statCards = [
      {
        id: 'active-requests',
        title: 'Active Emergency Requests',
        value: activeRequests,
        change: `${criticalRequests} critical pending`,
        changeType: 'urgent',
        subtitle: 'Under live dispatch triage',
        category: 'requests'
      },
      {
        id: 'blood-units',
        title: 'Available Blood Units',
        value: bloodUnits,
        change: `${universalDonorUnits} universal units`,
        changeType: 'positive',
        subtitle: `Across ${hospitals.length} Karnataka facilities`,
        category: 'blood'
      },
      {
        id: 'icu-beds',
        title: 'ICU Beds Available',
        value: icuBeds,
        change: `${icuAvailabilityPct.toFixed(0)}% of ICU capacity`,
        changeType: 'neutral',
        subtitle: `${icuBeds} / ${totalIcuBeds} ICU beds open`,
        category: 'icu'
      },
      {
        id: 'medicine-stock',
        title: 'Medicine Stock',
        value: medicineStock.toLocaleString('en-IN'),
        change: `${adequateLines}/${inventory.length} lines adequate`,
        changeType: 'positive',
        subtitle: 'IV fluids, oxygen, cardiac agents',
        category: 'medicine'
      },
      {
        id: 'successful-allocations',
        title: 'Successful Allocations',
        value: successfulAllocations,
        change: `${matchingAccuracy.toFixed(1)}% success rate`,
        changeType: 'positive',
        subtitle: `Avg dispatch time: ${avgResponseTime}`,
        category: 'allocations'
      },
      {
        id: 'critical-requests',
        title: 'Critical Requests',
        value: criticalRequests,
        change: 'Immediate triage required',
        changeType: 'negative',
        subtitle: 'Priority 4 Max-Heap head',
        category: 'critical'
      }
    ];

    return res.status(200).json({
      success: true,
      data: {
        activeRequests,
        bloodUnits,
        icuBeds,
        medicineStock,
        successfulAllocations,
        criticalRequests,
        statCards,
        connectedHospitals: hospitals.length,
        systemStatus: 'Online',
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('[DashboardController] Error generating stats:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve dashboard statistics'
    });
  }
}

module.exports = {
  getDashboardStats
};
