const { runAllocatorEngine } = require('../services/allocatorService');
const { getRouteMetrics } = require('../services/routingService');
const { pushNotification, broadcastEvent } = require('../services/eventBus');
const {
  hospitals,
  requests,
  allocationHistory,
  settings,
  DEFAULT_HOSPITAL,
  buildEngineInventoryPayload,
  buildEngineHospitalsPayload,
  buildEngineRoadsPayload,
  applyStockDeduction,
  persistStore
} = require('../utils/dataStore');

function resolveResourceKey(payload) {
  if (payload.bloodGroup) return payload.bloodGroup;
  if (payload.medicineName) return payload.medicineName;
  return payload.resource || payload.resourceType || 'A+ Blood';
}

/**
 * Runs a single request or batch through the C DSA Engine with live inventory & alpha/beta weights.
 */
async function executeEngineAllocation(payload) {
  const originName = payload.hospital || payload.originHospital || payload.patientLocation || DEFAULT_HOSPITAL;
  const originHosp = hospitals.find((h) => h.name === originName);
  const excludeHospitalId =
    Number(payload.excludeHospitalId) ||
    (payload.requestKind === 'hospital_transfer' && originHosp ? originHosp.id : 0);
  const targetHospitalId = Number(payload.targetHospitalId) || 0;

  const enginePayload = {
    alpha: payload.alpha !== undefined ? payload.alpha : settings.alpha,
    beta: payload.beta !== undefined ? payload.beta : settings.beta,
    hospitals: payload.hospitals || buildEngineHospitalsPayload(),
    roads: payload.roads || buildEngineRoadsPayload(),
    inventory: payload.inventory || buildEngineInventoryPayload(),
    requests: Array.isArray(payload.requests)
      ? payload.requests
      : [
          {
            requestId: payload.requestId || 101,
            patientName: payload.patientName || 'Patient',
            resource: resolveResourceKey(payload),
            bloodGroup: payload.bloodGroup || '',
            bloodComponent: payload.bloodComponent || 'Whole Blood',
            hospital: originName,
            priority: payload.priority || 'High',
            quantity: Number(payload.quantity) || 1,
            allowCompatible:
              payload.allowCompatible !== undefined
                ? Boolean(payload.allowCompatible)
                : Boolean(settings.allowCompatibleBlood),
            excludeHospitalId,
            targetHospitalId
          }
        ]
  };

  return runAllocatorEngine(enginePayload);
}

/**
 * POST /api/allocate
 */
async function allocateResource(req, res) {
  try {
    const payload = req.body || {};
    const engineResult = await executeEngineAllocation(payload);
    const primaryResult =
      engineResult.results && engineResult.results.length > 0 ? engineResult.results[0] : null;

    const allocationStatus = primaryResult ? primaryResult.status : 'Queued';
    const assignedHospital = primaryResult ? primaryResult.hospital : 'None';
    let distance = primaryResult && primaryResult.distance !== undefined ? primaryResult.distance : 0;
    let travelTime = primaryResult && primaryResult.travelTime !== undefined ? primaryResult.travelTime : 0;
    let routeMeta = null;

    if (allocationStatus === 'Allocated' && primaryResult?.hospitalId) {
      const origin =
        hospitals.find((h) => h.name === (payload.hospital || payload.originHospital)) || hospitals[0];
      const dest = hospitals.find((h) => h.id === primaryResult.hospitalId);
      if (origin && dest) {
        routeMeta = await getRouteMetrics(origin, dest);
        if (routeMeta) {
          distance = routeMeta.distanceKm;
          travelTime = routeMeta.travelTimeMins;
        }
      }

      const deduction = applyStockDeduction(
        primaryResult.hospitalId,
        primaryResult.matchedResource || primaryResult.resource,
        primaryResult.quantity || payload.quantity || 1,
        payload.bloodComponent
      );

      if (deduction && deduction.updatedStock <= 5) {
        pushNotification({
          type: 'low_stock',
          title: `Low Reserve Alert · ${assignedHospital}`,
          message: `${primaryResult.matchedResource || primaryResult.resource} is down to ${deduction.updatedStock} units.`,
          severity: deduction.updatedStock <= 2 ? 'critical' : 'warning',
          audience: ['hospital', 'blood_bank', 'admin'],
          targetPage: 'Inventory'
        });
      }
    }

    const estimatedResponseTime =
      allocationStatus === 'Allocated' ? `${Math.max(2, Math.round(travelTime || distance * 1.5 + 3))} mins` : 'Queued';

    if (payload.patientName) {
      const reqId = `REQ-${100 + requests.length + 1}`;
      const allocationId = allocationStatus === 'Allocated' ? `ALC-${Math.floor(1000 + Math.random() * 9000)}` : undefined;

      const storedReq = {
        id: reqId,
        patientName: payload.patientName,
        patientLocation: payload.patientLocation || payload.hospital || DEFAULT_HOSPITAL,
        originHospital: payload.originHospital || payload.hospital || DEFAULT_HOSPITAL,
        resourceType: payload.resourceType || payload.resource || 'A+ Blood',
        bloodGroup: payload.bloodGroup || '',
        bloodComponent: payload.bloodComponent || '',
        medicineName: payload.medicineName || '',
        resourceDetail: payload.bloodGroup || payload.medicineName || payload.resource || '',
        resource: payload.bloodGroup
          ? `${payload.bloodGroup} Blood (${payload.quantity || 1} Units)`
          : `${payload.resource || payload.resourceType} (${payload.quantity || 1})`,
        quantity: Number(payload.quantity) || 1,
        priority: payload.priority || 'High',
        emergencyNotes: payload.emergencyNotes || '',
        requestKind: payload.requestKind || 'patient',
        requestingHospitalId: Number(payload.excludeHospitalId) || undefined,
        assignedHospital: allocationStatus === 'Allocated' ? assignedHospital : '',
        distanceKm: distance,
        travelTimeMins: travelTime,
        costScore: primaryResult?.cost,
        stockRatio: primaryResult?.stockRatio,
        matchedResource: primaryResult?.matchedResource,
        allocationStatus,
        status: allocationStatus === 'Allocated' ? 'Allocated' : 'Pending',
        estimatedResponseTime,
        estimatedArrivalTime: estimatedResponseTime,
        allocationId,
        timestamp: 'Just now',
        createdAt: Date.now()
      };
      requests.unshift(storedReq);

      if (allocationStatus === 'Allocated') {
        allocationHistory.unshift({
          id: allocationId,
          requestId: reqId,
          patient: storedReq.patientName,
          hospital: assignedHospital,
          resource: storedReq.resource,
          quantity: storedReq.quantity,
          priority: storedReq.priority,
          distance,
          travelTimeMins: travelTime,
          costScore: primaryResult?.cost,
          stockRatio: primaryResult?.stockRatio,
          estimatedArrivalTime: estimatedResponseTime,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: Date.now(),
          status: 'Allocated',
          reasonSelected: primaryResult?.reason
        });

        pushNotification({
          type: 'allocation_completed',
          title: `Allocated · ${reqId}`,
          message: `${storedReq.patientName} matched to ${assignedHospital} (${estimatedResponseTime}).`,
          severity: 'success',
          audience: ['hospital', 'blood_bank', 'admin', 'citizen'],
          targetPage: 'Allocation Queue'
        });
      } else {
        pushNotification({
          type: 'low_stock',
          title: `Queued (Out of Stock) · ${reqId}`,
          message: `${storedReq.patientName} (${storedReq.resource}) held in priority queue awaiting stock.`,
          severity: 'warning',
          audience: ['hospital', 'blood_bank', 'admin'],
          targetPage: 'Allocation Queue'
        });
      }

      persistStore();
      broadcastEvent('state_updated', { reason: 'allocation', requestId: reqId });
    }

    return res.status(200).json({
      success: true,
      assignedHospital,
      distance,
      travelTime,
      routeSource: routeMeta?.source || 'dijkstra-graph',
      polyline: routeMeta?.polyline || [],
      steps: routeMeta?.steps || [],
      allocationStatus,
      estimatedResponseTime,
      cost: primaryResult?.cost,
      stockRatio: primaryResult?.stockRatio,
      matchedResource: primaryResult?.matchedResource,
      reason: primaryResult?.reason,
      ...engineResult
    });
  } catch (error) {
    console.error('[AllocatorController] Error executing engine:', error);
    const statusCode = error.code === 'ENGINE_NOT_FOUND' ? 503 : 500;
    return res.status(statusCode).json({
      success: false,
      message: 'Failed to process allocation through C engine',
      error: error.error || error.message || 'Engine execution failed',
      details: error
    });
  }
}

module.exports = {
  allocateResource,
  executeEngineAllocation
};
