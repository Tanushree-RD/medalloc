const { executeEngineAllocation } = require('./allocatorController');
const { getRouteMetrics } = require('../services/routingService');
const { pushNotification, broadcastEvent } = require('../services/eventBus');
const {
  hospitals,
  requests,
  allocationHistory,
  DEFAULT_HOSPITAL,
  applyStockDeduction,
  persistStore
} = require('../utils/dataStore');

function getRequests(req, res) {
  try {
    return res.status(200).json({
      success: true,
      count: requests.length,
      data: requests
    });
  } catch (error) {
    console.error('[RequestController] Error fetching requests:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve emergency requests'
    });
  }
}

async function createRequest(req, res) {
  try {
    const {
      patientName,
      patientAge,
      patientGender,
      patientLocation,
      originHospital,
      citizenId,
      citizenName,
      resourceType,
      bloodGroup,
      bloodComponent,
      medicineName,
      quantity,
      priority,
      emergencyNotes,
      requestKind = 'patient',
      requestingHospitalId,
      autoAllocate = true,
      allowCompatible = true
    } = req.body;

    if (!patientName || !resourceType) {
      return res.status(400).json({
        success: false,
        error: 'Patient Name and Resource Type are required.'
      });
    }

    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const reqId = `REQ-${100 + requests.length + 1}`;
    const originName = originHospital || DEFAULT_HOSPITAL;
    const originObjForId = hospitals.find((h) => h.name === originName);
    const parsedReqHospId = Number(requestingHospitalId) || (requestKind === 'hospital_transfer' && originObjForId ? originObjForId.id : 0);
    const displayResource = bloodGroup
      ? `${bloodGroup} ${bloodComponent || 'Blood'} (${qty} Unit${qty > 1 ? 's' : ''})`
      : medicineName
      ? `${medicineName} (${qty} Units)`
      : `${resourceType} (${qty})`;

    let assignedHospital = '';
    let distanceKm = 0;
    let travelTimeMins = 0;
    let allocationStatus = 'Pending';
    let status = 'Pending';
    let estimatedResponseTime = 'Awaiting triage';
    let costScore;
    let stockRatio;
    let matchedResource;
    let allocationId;
    let reasonSelected;
    let routeMeta = null;

    if (autoAllocate) {
      try {
        const engineResponse = await executeEngineAllocation({
          requestId: 100 + requests.length + 1,
          patientName,
          resourceType,
          bloodGroup,
          bloodComponent,
          medicineName,
          hospital: originName,
          priority: priority || 'High',
          quantity: qty,
          allowCompatible,
          requestKind,
          excludeHospitalId: parsedReqHospId
        });

        const primary = engineResponse?.results?.[0];
        if (primary) {
          allocationStatus = primary.status;
          if (primary.status === 'Allocated') {
            status = 'Allocated';
            assignedHospital = primary.hospital;
            distanceKm = primary.distance || 0;
            travelTimeMins = primary.travelTime || 0;
            costScore = primary.cost;
            stockRatio = primary.stockRatio;
            matchedResource = primary.matchedResource;
            reasonSelected = primary.reason;
            allocationId = `ALC-${Math.floor(1000 + Math.random() * 9000)}`;

            const originObj = hospitals.find((h) => h.name === originName) || hospitals[0];
            const destObj = hospitals.find((h) => h.id === primary.hospitalId);
            if (originObj && destObj) {
              routeMeta = await getRouteMetrics(originObj, destObj);
              if (routeMeta) {
                distanceKm = routeMeta.distanceKm;
                travelTimeMins = routeMeta.travelTimeMins;
              }
            }
            estimatedResponseTime = `${Math.max(2, Math.round(travelTimeMins || distanceKm * 1.5 + 3))} mins`;
            applyStockDeduction(primary.hospitalId, primary.matchedResource || primary.resource, qty, bloodComponent);
          } else {
            status = 'Pending';
            allocationStatus = 'Queued';
            estimatedResponseTime = 'Queued (Out of stock)';
            reasonSelected = primary.reason;
          }
        }
      } catch (engineErr) {
        console.warn('[RequestController] Engine warning:', engineErr.message || engineErr);
      }
    }

    const newRequest = {
      id: reqId,
      patientName: patientName.trim(),
      patientAge: patientAge || 42,
      patientGender: patientGender || 'M',
      patientLocation: patientLocation || originName,
      originHospital: originName,
      citizenId,
      citizenName,
      resourceType,
      bloodGroup: bloodGroup || '',
      bloodComponent: bloodComponent || '',
      medicineName: medicineName || '',
      resourceDetail: bloodGroup || medicineName || resourceType,
      resource: displayResource,
      quantity: qty,
      priority: priority || 'High',
      emergencyNotes: emergencyNotes || '',
      requestKind,
      requestingHospitalId: parsedReqHospId || undefined,
      assignedHospital,
      distanceKm,
      travelTimeMins,
      costScore,
      stockRatio,
      matchedResource,
      allocationStatus,
      status,
      estimatedResponseTime,
      estimatedArrivalTime: estimatedResponseTime,
      allocationId,
      reasonSelected,
      routeSource: routeMeta?.source,
      timestamp: 'Just now',
      createdAt: Date.now()
    };

    requests.unshift(newRequest);

    if (status === 'Allocated' && allocationId) {
      allocationHistory.unshift({
        id: allocationId,
        requestId: reqId,
        patient: newRequest.patientName,
        hospital: assignedHospital,
        resource: displayResource,
        quantity: qty,
        priority: newRequest.priority,
        distance: distanceKm,
        travelTimeMins,
        costScore,
        stockRatio,
        estimatedArrivalTime: estimatedResponseTime,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: Date.now(),
        status: 'Allocated',
        reasonSelected
      });
    }

    pushNotification({
      type: status === 'Allocated' ? 'allocation_completed' : 'request_submitted',
      title:
        status === 'Allocated'
          ? `Allocated · ${reqId}`
          : allocationStatus === 'Queued'
          ? `Queued (Stock Short) · ${reqId}`
          : `New ${newRequest.priority} Request · ${reqId}`,
      message:
        status === 'Allocated'
          ? `${newRequest.patientName} assigned to ${assignedHospital} (${estimatedResponseTime}).`
          : `${newRequest.patientName} requires ${displayResource} (${newRequest.priority}).`,
      severity: newRequest.priority === 'Critical' ? 'critical' : status === 'Allocated' ? 'success' : 'warning',
      audience: ['hospital', 'blood_bank', 'admin', 'citizen'],
      citizenId,
      targetPage: 'Allocation Queue'
    });

    persistStore();
    broadcastEvent('state_updated', { reason: 'request_created', requestId: reqId });

    return res.status(201).json({
      success: true,
      message: status === 'Allocated' ? 'Emergency request allocated via C DSA engine' : 'Emergency request queued',
      data: newRequest
    });
  } catch (error) {
    console.error('[RequestController] Error creating request:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create emergency request'
    });
  }
}

async function transitionRequestStatus(req, res, targetStatus) {
  const { id } = req.params;
  const item = requests.find((r) => r.id === id);
  if (!item) {
    return res.status(404).json({ success: false, error: `Request ${id} not found` });
  }

  if (targetStatus === 'Allocate') {
    const fulfillingHospitalId = Number(req.body?.hospitalId || req.body?.fulfillingHospitalId || 0);
    const engineRes = await executeEngineAllocation({
      requestId: parseInt(id.replace(/\D/g, ''), 10) || 101,
      patientName: item.patientName,
      resourceType: item.resourceType,
      bloodGroup: item.bloodGroup,
      bloodComponent: item.bloodComponent,
      medicineName: item.medicineName,
      hospital: item.originHospital || item.patientLocation,
      priority: item.priority,
      quantity: item.quantity,
      requestKind: item.requestKind,
      excludeHospitalId: item.requestingHospitalId || 0,
      targetHospitalId: fulfillingHospitalId
    });

    const primary = engineRes?.results?.[0];
    if (!primary || primary.status !== 'Allocated') {
      item.allocationStatus = 'Queued';
      item.status = 'Pending';
      item.reasonSelected = primary?.reason || 'Insufficient stock across network; held in queue.';
      persistStore();
      broadcastEvent('state_updated', { reason: 'request_queued', requestId: id });
      return res.status(200).json({ success: true, allocated: false, data: item });
    }

    const originObj = hospitals.find((h) => h.name === item.originHospital) || hospitals[0];
    const destObj = hospitals.find((h) => h.id === primary.hospitalId);
    const routeMeta = originObj && destObj ? await getRouteMetrics(originObj, destObj) : null;

    item.status = 'Allocated';
    item.allocationStatus = 'Allocated';
    item.assignedHospital = primary.hospital;
    item.distanceKm = routeMeta ? routeMeta.distanceKm : primary.distance;
    item.travelTimeMins = routeMeta ? routeMeta.travelTimeMins : primary.travelTime;
    item.costScore = primary.cost;
    item.stockRatio = primary.stockRatio;
    item.matchedResource = primary.matchedResource;
    item.reasonSelected = primary.reason;
    item.estimatedArrivalTime = `${Math.max(2, Math.round(item.travelTimeMins || item.distanceKm * 1.5 + 3))} mins`;
    item.estimatedResponseTime = item.estimatedArrivalTime;
    item.allocationId = item.allocationId || `ALC-${Math.floor(1000 + Math.random() * 9000)}`;

    const deduction = applyStockDeduction(
      primary.hospitalId,
      primary.matchedResource || primary.resource,
      item.quantity,
      item.bloodComponent
    );

    allocationHistory.unshift({
      id: item.allocationId,
      requestId: item.id,
      patient: item.patientName,
      hospital: item.assignedHospital,
      resource: item.resource || item.resourceType,
      quantity: item.quantity,
      priority: item.priority,
      distance: item.distanceKm,
      travelTimeMins: item.travelTimeMins,
      costScore: item.costScore,
      stockRatio: item.stockRatio,
      estimatedArrivalTime: item.estimatedArrivalTime,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: Date.now(),
      status: 'Allocated',
      reasonSelected: item.reasonSelected
    });

    pushNotification({
      type: 'allocation_completed',
      title: `Resources Allocated · ${item.id}`,
      message: `${item.patientName} assigned to ${item.assignedHospital}. ETA ${item.estimatedArrivalTime}.`,
      severity: 'success',
      audience: ['hospital', 'blood_bank', 'admin', 'citizen'],
      citizenId: item.citizenId,
      targetPage: 'Track Request Status'
    });

    persistStore();
    broadcastEvent('state_updated', { reason: 'request_allocated', requestId: id });
    return res.status(200).json({ success: true, allocated: true, deduction, data: item });
  }

  item.status = targetStatus;
  item.allocationStatus = targetStatus;
  if (targetStatus === 'Completed' || targetStatus === 'Cancelled') {
    allocationHistory.forEach((h) => {
      if (h.requestId === id) h.status = targetStatus;
    });
  }
  pushNotification({
    type: 'info',
    title: `Request ${targetStatus} · ${id}`,
    message: `${item.patientName}'s request is now ${targetStatus}.`,
    severity: targetStatus === 'Completed' ? 'success' : 'info',
    audience: ['hospital', 'citizen', 'admin'],
    citizenId: item.citizenId,
    targetPage: 'Track Request Status'
  });

  persistStore();
  broadcastEvent('state_updated', { reason: 'request_updated', requestId: id });
  return res.status(200).json({ success: true, data: item });
}

module.exports = {
  getRequests,
  createRequest,
  processRequest: (req, res) => transitionRequestStatus(req, res, 'Processing'),
  allocateExistingRequest: (req, res) => transitionRequestStatus(req, res, 'Allocate'),
  completeRequest: (req, res) => transitionRequestStatus(req, res, 'Completed'),
  cancelRequest: (req, res) => transitionRequestStatus(req, res, 'Cancelled')
};
