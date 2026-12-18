const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

process.env.NODE_ENV = 'test';

const { runAllocatorEngine } = require('../server/src/services/allocatorService');
const app = require('../server/src/index');

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('Slide 15 Test 1 & 3: Critical first & Tie earlier wins', async () => {
  const res = await runAllocatorEngine({
    requests: [
      { requestId: 1, arrivalSeq: 1, patientName: 'Low Patient', resource: 'ICU Bed', hospital: '1', priority: 'Low', quantity: 1 },
      { requestId: 2, arrivalSeq: 2, patientName: 'High Early', resource: 'A+', bloodGroup: 'A+', hospital: '1', priority: 'High', quantity: 1 },
      { requestId: 3, arrivalSeq: 3, patientName: 'High Late', resource: 'A+', bloodGroup: 'A+', hospital: '1', priority: 'High', quantity: 1 },
      { requestId: 4, arrivalSeq: 4, patientName: 'Critical Patient', resource: 'O-', bloodGroup: 'O-', hospital: '1', priority: 'Critical', quantity: 1 }
    ]
  });

  assert.equal(res.success, true);
  assert.equal(res.processedRequests, 4);
  assert.equal(res.results[0].patientName, 'Critical Patient');
  assert.equal(res.results[1].patientName, 'High Early');
  assert.equal(res.results[2].patientName, 'High Late');
  assert.equal(res.results[3].patientName, 'Low Patient');
});

test('Slide 15 Test 2: Enough stock + Min-Cost (alpha*travelTime + beta*(1-stockRatio))', async () => {
  // Hospital 1 has only 1 unit (too short for 2 units); Hospital 4 has 5 units (6 mins); Hospital 3 has 8 units (10 mins)
  const res = await runAllocatorEngine({
    alpha: 1.0,
    beta: 10.0,
    inventory: [
      { key: 'O-', hospitalId: 1, hospitalName: 'Indiana Hospital & Heart Institute', stock: 1, maxCapacity: 40, isBlood: true, isBed: false },
      { key: 'O-', hospitalId: 4, hospitalName: 'Father Muller Hospital', stock: 5, maxCapacity: 40, isBlood: true, isBed: false },
      { key: 'O-', hospitalId: 3, hospitalName: 'A.J. Hospital & Research Centre', stock: 8, maxCapacity: 40, isBlood: true, isBed: false }
    ],
    requests: [
      { requestId: 10, patientName: 'Trauma Case', resource: 'O-', bloodGroup: 'O-', hospital: '1', priority: 'Critical', quantity: 2, allowCompatible: false }
    ]
  });

  assert.equal(res.results[0].status, 'Allocated');
  assert.equal(res.results[0].hospital, 'Father Muller Hospital');
  assert.equal(res.results[0].travelTime, 6);
  assert.ok(res.results[0].cost > 0);
});

test('Slide 15 Test 4: Out of stock enters Queued state', async () => {
  const res = await runAllocatorEngine({
    requests: [
      { requestId: 20, patientName: 'Antidote Case', resource: 'Rare Antidote XYZ', hospital: '1', priority: 'Critical', quantity: 1 }
    ]
  });

  assert.equal(res.results[0].status, 'Queued');
  assert.equal(res.results[0].hospital, 'None');
});

test('Slide 15 Test 5: Live stock deduction prevents double-allocation', async () => {
  const res = await runAllocatorEngine({
    inventory: [
      { key: 'ICU_BEDS', hospitalId: 1, hospitalName: 'Indiana Hospital & Heart Institute', stock: 1, maxCapacity: 10, isBlood: false, isBed: true },
      { key: 'ICU_BEDS', hospitalId: 4, hospitalName: 'Father Muller Hospital', stock: 1, maxCapacity: 10, isBlood: false, isBed: true }
    ],
    requests: [
      { requestId: 31, arrivalSeq: 1, patientName: 'ICU First', resource: 'ICU Bed', hospital: '1', priority: 'Critical', quantity: 1 },
      { requestId: 32, arrivalSeq: 2, patientName: 'ICU Second', resource: 'ICU Bed', hospital: '1', priority: 'Critical', quantity: 1 },
      { requestId: 33, arrivalSeq: 3, patientName: 'ICU Third', resource: 'ICU Bed', hospital: '1', priority: 'Critical', quantity: 1 }
    ]
  });

  assert.equal(res.results[0].status, 'Allocated');
  assert.equal(res.results[0].hospital, 'Indiana Hospital & Heart Institute');
  assert.equal(res.results[1].status, 'Allocated');
  assert.equal(res.results[1].hospital, 'Father Muller Hospital');
  assert.equal(res.results[2].status, 'Queued');
});

test('Blood compatibility fallback uses O- universal donor when A- is empty', async () => {
  const res = await runAllocatorEngine({
    inventory: [
      { key: 'A-', hospitalId: 1, hospitalName: 'Indiana Hospital & Heart Institute', stock: 0, maxCapacity: 40, isBlood: true, isBed: false },
      { key: 'O-', hospitalId: 1, hospitalName: 'Indiana Hospital & Heart Institute', stock: 4, maxCapacity: 40, isBlood: true, isBed: false }
    ],
    requests: [
      { requestId: 40, patientName: 'Compat Case', resource: 'A- Blood', bloodGroup: 'A-', hospital: '1', priority: 'Critical', quantity: 2, allowCompatible: true }
    ]
  });

  assert.equal(res.results[0].status, 'Allocated');
  assert.equal(res.results[0].matchedResource, 'O-');
});

test('Express REST API integration: hospitals, allocate, routing, forecast, HMS, admin', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const hRes = await fetch(`${baseUrl}/api/hospitals`).then((r) => r.json());
    assert.equal(hRes.success, true);
    assert.equal(hRes.count, 7);

    const allocRes = await fetch(`${baseUrl}/api/allocate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientName: 'API Test Patient',
        resourceType: 'Blood Products',
        bloodGroup: 'O-',
        bloodComponent: 'Packed RBC',
        hospital: 'Indiana Hospital & Heart Institute',
        priority: 'Critical',
        quantity: 2
      })
    }).then((r) => r.json());
    assert.equal(allocRes.success, true);
    assert.equal(allocRes.allocationStatus, 'Allocated');

    const routeRes = await fetch(`${baseUrl}/api/routing/route?originId=1&destinationId=4`).then((r) => r.json());
    assert.equal(routeRes.success, true);
    assert.ok(routeRes.distanceKm >= 0);
    assert.ok(routeRes.travelTimeMins >= 2);

    const forecastRes = await fetch(`${baseUrl}/api/analytics/forecast`).then((r) => r.json());
    assert.equal(forecastRes.success, true);
    assert.equal(forecastRes.data.projectedSeries.length, 7);

    const hmsRes = await fetch(`${baseUrl}/api/hms/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    }).then((r) => r.json());
    assert.equal(hmsRes.success, true);
    assert.equal(hmsRes.syncedCount, 7);

    const adminRes = await fetch(`${baseUrl}/api/admin/overview`).then((r) => r.json());
    assert.equal(adminRes.success, true);
    assert.equal(adminRes.data.summary.hospitals, 7);

    // Register & connect a new 8th hospital
    const regRes = await fetch(`${baseUrl}/api/hospitals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'City Care Hospital Kadri',
        location: 'Kadri, Mangaluru',
        latitude: 12.8886,
        longitude: 74.8559,
        icuTotal: 25,
        icuAvailable: 10,
        bloodAvailability: { 'O+': 15, 'O-': 8, 'A+': 12, 'A-': 4, 'B+': 10, 'B-': 4, 'AB+': 5, 'AB-': 2 }
      })
    }).then((r) => r.json());
    assert.equal(regRes.success, true);
    assert.equal(regRes.data.id, 8);
    assert.equal(regRes.data.name, 'City Care Hospital Kadri');

    // Inter-hospital request from Indiana Hospital must allocate from a partner hospital, not Indiana itself
    const transferRes = await fetch(`${baseUrl}/api/allocate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientName: 'ICU Ward Transfer',
        resourceType: 'Blood Products',
        bloodGroup: 'O-',
        hospital: 'Indiana Hospital & Heart Institute',
        requestKind: 'hospital_transfer',
        priority: 'Critical',
        quantity: 2
      })
    }).then((r) => r.json());
    assert.equal(transferRes.success, true);
    assert.equal(transferRes.allocationStatus, 'Allocated');
    assert.notEqual(transferRes.assignedHospital, 'Indiana Hospital & Heart Institute');

    // Pending request can be explicitly fulfilled by newly registered hospital #8
    const pendingReqRes = await fetch(`${baseUrl}/api/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientName: 'Partner Fulfillment Test',
        originHospital: 'KMC Hospital (Hampankatta & Attavar)',
        resourceType: 'ICU Bed',
        quantity: 1,
        priority: 'High',
        autoAllocate: false
      })
    }).then((r) => r.json());
    assert.equal(pendingReqRes.success, true);

    const manualAllocRes = await fetch(`${baseUrl}/api/requests/${pendingReqRes.data.id}/allocate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hospitalId: regRes.data.id })
    }).then((r) => r.json());
    assert.equal(manualAllocRes.success, true);
    assert.equal(manualAllocRes.allocated, true);
    assert.equal(manualAllocRes.data.assignedHospital, 'City Care Hospital Kadri');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
