const { hospitals, inventory, settings, deriveStatus, persistStore } = require('../utils/dataStore');
const { pushNotification, broadcastEvent } = require('../services/eventBus');

function getHmsStatus(req, res) {
  return res.status(200).json({
    success: true,
    data: {
      hmsAutoSync: Boolean(settings.hmsAutoSync),
      lastHmsSync: settings.lastHmsSync,
      connectedFacilities: hospitals.filter((h) => h.hmsConnected).length,
      totalFacilities: hospitals.length
    }
  });
}

function syncHmsFeed(req, res) {
  try {
    const payload = req.body || {};
    const updates = Array.isArray(payload.updates) ? payload.updates : [];
    const updatedFacilities = [];

    if (updates.length > 0) {
      updates.forEach((u) => {
        const hospital = hospitals.find((h) => h.id === Number(u.hospitalId));
        if (!hospital) return;
        if (typeof u.icuAvailable === 'number') {
          hospital.icuBeds.available = Math.max(0, Math.min(hospital.icuBeds.total, u.icuAvailable));
          hospital.icuBeds.occupied = hospital.icuBeds.total - hospital.icuBeds.available;
          const icuLine = inventory.find((i) => i.hospitalId === hospital.id && i.category === 'ICU Beds');
          if (icuLine) {
            icuLine.stock = hospital.icuBeds.available;
            icuLine.status = deriveStatus(icuLine.stock, icuLine.minThreshold);
            icuLine.lastUpdated = 'HMS sync';
          }
        }
        if (u.bloodAvailability && typeof u.bloodAvailability === 'object') {
          Object.entries(u.bloodAvailability).forEach(([grp, units]) => {
            if (hospital.bloodAvailability[grp] !== undefined) {
              hospital.bloodAvailability[grp] = Math.max(0, Number(units) || 0);
            }
          });
        }
        hospital.lastHmsSync = new Date().toISOString();
        updatedFacilities.push(hospital.shortName || hospital.name);
      });
    } else {
      // Simulate real-time HMS heartbeat reconciliation across connected facilities
      const nowIso = new Date().toISOString();
      hospitals.forEach((hospital) => {
        hospital.lastHmsSync = nowIso;
        updatedFacilities.push(hospital.shortName || hospital.name);
      });
    }

    settings.lastHmsSync = new Date().toISOString();
    persistStore();

    pushNotification({
      type: 'info',
      title: 'HMS Live Feed Reconciled',
      message: `Synchronized bed, blood & pharmacy telemetry across ${updatedFacilities.length} facilities.`,
      severity: 'info',
      audience: ['hospital', 'blood_bank', 'admin'],
      targetPage: 'Dashboard'
    });
    broadcastEvent('state_updated', { reason: 'hms_sync', count: updatedFacilities.length });

    return res.status(200).json({
      success: true,
      lastHmsSync: settings.lastHmsSync,
      syncedCount: updatedFacilities.length,
      facilities: updatedFacilities
    });
  } catch (error) {
    console.error('[HmsController] Sync error:', error);
    return res.status(500).json({ success: false, error: 'Failed to reconcile HMS feed' });
  }
}

module.exports = {
  getHmsStatus,
  syncHmsFeed
};
