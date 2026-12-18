const fs = require('fs');
const path = require('path');

/**
 * MedAlloc Server Data Store — Mangaluru Emergency Resource Network (7 Hospitals)
 *
 * Unified across the Next.js frontend, Express API, and C DSA Engine.
 * Persists live mutations to server/data/store.json when running outside test mode.
 */

const STORE_FILE = path.resolve(__dirname, '../../data/store.json');
const FACILITY_CONTACT = '24/7 emergency desk · 108';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function createInitialHospitals() {
  const base = [
    {
      id: 1,
      name: 'Indiana Hospital & Heart Institute',
      shortName: 'Indiana Hospital',
      type: 'Private hospital',
      location: 'Pumpwell, Mangaluru',
      latitude: 12.8676,
      longitude: 74.8663,
      distanceKm: 20.8,
      status: 'Available',
      statusColor: 'emerald',
      rating: 4.8,
      reviewCount: 11500,
      open24x7: true,
      bloodAvailability: { 'A+': 34, 'A-': 12, 'B+': 28, 'B-': 10, 'AB+': 16, 'AB-': 5, 'O+': 38, 'O-': 14 },
      icuBeds: { total: 64, occupied: 52, available: 12 },
      equipment: { ventilators: 26, oxygenCylinders: 88 },
      medicines: [
        { name: 'Paracetamol (500mg IV)', stock: 520, unit: 'vials' },
        { name: 'Ceftriaxone (1g)', stock: 310, unit: 'vials' },
        { name: 'Medical Oxygen 50L', stock: 88, unit: 'cylinders' },
        { name: 'Insulin (Regular)', stock: 70, unit: 'vials' }
      ],
      ambulances: { total: 8, available: 5 },
      doctorsAvailable: 38
    },
    {
      id: 2,
      name: 'KMC Hospital (Hampankatta & Attavar)',
      shortName: 'KMC Hospital',
      type: 'Private hospital',
      location: 'Hampankatta, Mangaluru',
      latitude: 12.8729,
      longitude: 74.8492,
      distanceKm: 19.7,
      status: 'Busy',
      statusColor: 'amber',
      rating: 4.7,
      reviewCount: 6900,
      open24x7: true,
      bloodAvailability: { 'A+': 30, 'A-': 10, 'B+': 26, 'B-': 9, 'AB+': 14, 'AB-': 4, 'O+': 34, 'O-': 12 },
      icuBeds: { total: 72, occupied: 61, available: 11 },
      equipment: { ventilators: 24, oxygenCylinders: 80 },
      medicines: [
        { name: 'Paracetamol (500mg IV)', stock: 480, unit: 'vials' },
        { name: 'Ceftriaxone (1g)', stock: 290, unit: 'vials' },
        { name: 'Medical Oxygen 50L', stock: 80, unit: 'cylinders' },
        { name: 'Insulin (Regular)', stock: 65, unit: 'vials' }
      ],
      ambulances: { total: 9, available: 6 },
      doctorsAvailable: 46
    },
    {
      id: 3,
      name: 'A.J. Hospital & Research Centre',
      shortName: 'A.J. Hospital',
      type: 'General hospital',
      location: 'Kuntikana, Mangaluru',
      latitude: 12.8994,
      longitude: 74.8439,
      distanceKm: 16.8,
      status: 'Available',
      statusColor: 'emerald',
      rating: 4.5,
      reviewCount: 6500,
      open24x7: true,
      bloodAvailability: { 'A+': 28, 'A-': 9, 'B+': 24, 'B-': 8, 'AB+': 13, 'AB-': 4, 'O+': 30, 'O-': 11 },
      icuBeds: { total: 56, occupied: 47, available: 9 },
      equipment: { ventilators: 20, oxygenCylinders: 72 },
      medicines: [
        { name: 'Paracetamol (500mg IV)', stock: 440, unit: 'vials' },
        { name: 'Ceftriaxone (1g)', stock: 260, unit: 'vials' },
        { name: 'Medical Oxygen 50L', stock: 72, unit: 'cylinders' },
        { name: 'Insulin (Regular)', stock: 60, unit: 'vials' }
      ],
      ambulances: { total: 7, available: 4 },
      doctorsAvailable: 32
    },
    {
      id: 4,
      name: 'Father Muller Hospital',
      shortName: 'Father Muller',
      type: 'Private hospital',
      location: 'Kankanady, Mangaluru',
      latitude: 12.8658,
      longitude: 74.8577,
      distanceKm: 20.6,
      status: 'Low Stock',
      statusColor: 'rose',
      rating: 3.6,
      reviewCount: 1600,
      open24x7: true,
      bloodAvailability: { 'A+': 24, 'A-': 8, 'B+': 22, 'B-': 7, 'AB+': 12, 'AB-': 3, 'O+': 28, 'O-': 10 },
      icuBeds: { total: 48, occupied: 42, available: 6 },
      equipment: { ventilators: 16, oxygenCylinders: 64 },
      medicines: [
        { name: 'Paracetamol (500mg IV)', stock: 380, unit: 'vials' },
        { name: 'Ceftriaxone (1g)', stock: 220, unit: 'vials' },
        { name: 'Medical Oxygen 50L', stock: 64, unit: 'cylinders' },
        { name: 'Insulin (Regular)', stock: 55, unit: 'vials' }
      ],
      ambulances: { total: 6, available: 3 },
      doctorsAvailable: 28
    },
    {
      id: 5,
      name: 'Yenepoya Speciality Hospital',
      shortName: 'Yenepoya Hospital',
      type: 'Private hospital',
      location: 'Kodailbail, Mangaluru',
      latitude: 12.8732,
      longitude: 74.8415,
      distanceKm: 19.3,
      status: 'Available',
      statusColor: 'emerald',
      rating: 4.1,
      reviewCount: 1100,
      open24x7: true,
      bloodAvailability: { 'A+': 20, 'A-': 7, 'B+': 18, 'B-': 6, 'AB+': 10, 'AB-': 3, 'O+': 24, 'O-': 8 },
      icuBeds: { total: 36, occupied: 30, available: 6 },
      equipment: { ventilators: 14, oxygenCylinders: 54 },
      medicines: [
        { name: 'Paracetamol (500mg IV)', stock: 320, unit: 'vials' },
        { name: 'Ceftriaxone (1g)', stock: 180, unit: 'vials' },
        { name: 'Medical Oxygen 50L', stock: 54, unit: 'cylinders' },
        { name: 'Insulin (Regular)', stock: 50, unit: 'vials' }
      ],
      ambulances: { total: 5, available: 3 },
      doctorsAvailable: 22
    },
    {
      id: 6,
      name: 'Justice K.S. Hegde Charitable Hospital',
      shortName: 'K.S. Hegde Hospital',
      type: 'Hospital',
      location: 'Deralakatte, Mangaluru',
      latitude: 12.808,
      longitude: 74.886,
      distanceKm: 27.8,
      status: 'Busy',
      statusColor: 'amber',
      rating: 4.4,
      reviewCount: 1800,
      open24x7: true,
      bloodAvailability: { 'A+': 26, 'A-': 8, 'B+': 22, 'B-': 7, 'AB+': 12, 'AB-': 4, 'O+': 30, 'O-': 10 },
      icuBeds: { total: 60, occupied: 49, available: 11 },
      equipment: { ventilators: 18, oxygenCylinders: 70 },
      medicines: [
        { name: 'Paracetamol (500mg IV)', stock: 420, unit: 'vials' },
        { name: 'Ceftriaxone (1g)', stock: 240, unit: 'vials' },
        { name: 'Medical Oxygen 50L', stock: 70, unit: 'cylinders' },
        { name: 'Insulin (Regular)', stock: 45, unit: 'vials' }
      ],
      ambulances: { total: 8, available: 5 },
      doctorsAvailable: 34
    },
    {
      id: 7,
      name: 'Unity Hospital',
      shortName: 'Unity Hospital',
      type: 'Hospital',
      location: 'Kankanady, Mangaluru',
      latitude: 12.8677,
      longitude: 74.8516,
      distanceKm: 20.3,
      status: 'Available',
      statusColor: 'emerald',
      rating: 4.5,
      reviewCount: 1900,
      open24x7: true,
      bloodAvailability: { 'A+': 18, 'A-': 6, 'B+': 16, 'B-': 5, 'AB+': 9, 'AB-': 2, 'O+': 22, 'O-': 7 },
      icuBeds: { total: 32, occupied: 27, available: 5 },
      equipment: { ventilators: 12, oxygenCylinders: 48 },
      medicines: [
        { name: 'Paracetamol (500mg IV)', stock: 300, unit: 'vials' },
        { name: 'Ceftriaxone (1g)', stock: 170, unit: 'vials' },
        { name: 'Medical Oxygen 50L', stock: 48, unit: 'cylinders' },
        { name: 'Insulin (Regular)', stock: 40, unit: 'vials' }
      ],
      ambulances: { total: 5, available: 2 },
      doctorsAvailable: 20
    }
  ];

  return base.map((h) => {
    const bloodComponents = {};
    BLOOD_GROUPS.forEach((group) => {
      const total = h.bloodAvailability[group] || 0;
      bloodComponents[group] = {
        'Whole Blood': Math.max(1, Math.round(total * 0.35)),
        'Packed RBC': Math.max(1, Math.round(total * 0.35)),
        'Platelets': Math.max(0, Math.round(total * 0.15)),
        'Plasma': Math.max(0, total - Math.round(total * 0.35) * 2 - Math.round(total * 0.15))
      };
    });
    return {
      ...h,
      bloodComponents,
      contact: FACILITY_CONTACT,
      hmsConnected: true,
      lastHmsSync: new Date().toISOString()
    };
  });
}

const THRESHOLDS = {
  universalBlood: 12,
  commonBlood: 12,
  icuBeds: 8,
  medicine: 0.15,
  oxygen: 20,
  ventilator: 5,
  ambulances: 2,
  doctors: 6
};

function deriveStatus(stock, minThreshold) {
  if (stock <= Math.floor(minThreshold / 2)) return 'Critical';
  if (stock <= minThreshold) return 'Low';
  return 'Adequate';
}

function buildFacilityInventory(facility) {
  const medicine = facility.medicines[0];
  const medicineThreshold = Math.max(20, Math.round(medicine.stock * THRESHOLDS.medicine));

  const lines = [
    { category: 'Blood', name: 'O- Blood', stock: facility.bloodAvailability['O-'], minThreshold: THRESHOLDS.universalBlood, unit: 'units', maxCapacity: 40 },
    { category: 'Blood', name: 'A+ Blood', stock: facility.bloodAvailability['A+'], minThreshold: THRESHOLDS.commonBlood, unit: 'units', maxCapacity: 40 },
    { category: 'ICU Beds', name: 'ICU Beds', stock: facility.icuBeds.available, minThreshold: THRESHOLDS.icuBeds, unit: 'beds', maxCapacity: facility.icuBeds.total },
    { category: 'Medicine', name: medicine.name, stock: medicine.stock, minThreshold: medicineThreshold, unit: medicine.unit, maxCapacity: 600 },
    { category: 'Oxygen', name: 'Medical Oxygen 50L', stock: facility.equipment.oxygenCylinders, minThreshold: THRESHOLDS.oxygen, unit: 'cylinders', maxCapacity: 100 },
    { category: 'Equipment', name: 'Mechanical Ventilator', stock: facility.equipment.ventilators, minThreshold: THRESHOLDS.ventilator, unit: 'units', maxCapacity: 30 },
    { category: 'Ambulances', name: 'Ambulances', stock: facility.ambulances.available, minThreshold: THRESHOLDS.ambulances, unit: 'vehicles', maxCapacity: facility.ambulances.total },
    { category: 'Doctors', name: 'Emergency Doctors', stock: facility.doctorsAvailable, minThreshold: THRESHOLDS.doctors, unit: 'on duty', maxCapacity: 50 }
  ];

  return lines.map((line, index) => ({
    id: `INV-${facility.id}${String(index + 1).padStart(2, '0')}`,
    name: line.name,
    category: line.category,
    hospitalId: facility.id,
    hospitalName: facility.name,
    stock: line.stock,
    minThreshold: line.minThreshold,
    maxCapacity: line.maxCapacity,
    unit: line.unit,
    status: deriveStatus(line.stock, line.minThreshold),
    lastUpdated: 'Just now'
  }));
}

function createInitialRequests() {
  const now = Date.now();
  return [
    {
      id: 'REQ-101',
      patientName: 'Ramesh Shetty',
      patientLocation: 'Pumpwell, Mangaluru',
      originHospital: 'Indiana Hospital & Heart Institute',
      citizenId: 'cit-001',
      citizenName: 'Aarav Shetty',
      resourceType: 'Blood Products',
      bloodGroup: 'A+',
      bloodComponent: 'Packed RBC',
      medicineName: '',
      resourceDetail: 'A+',
      resource: 'A+ Blood (2 Units)',
      quantity: 2,
      priority: 'Critical',
      assignedHospital: 'Indiana Hospital & Heart Institute',
      distanceKm: 0,
      travelTimeMins: 4,
      allocationStatus: 'Allocated',
      status: 'Allocated',
      estimatedResponseTime: '4 mins',
      estimatedArrivalTime: '4 mins',
      allocationId: 'ALC-4810',
      costScore: 1.5,
      stockRatio: 0.85,
      timestamp: '5 mins ago',
      createdAt: now - 5 * 60000
    },
    {
      id: 'REQ-102',
      patientName: 'Sunitha Nair',
      patientLocation: 'Hampankatta, Mangaluru',
      originHospital: 'KMC Hospital (Hampankatta & Attavar)',
      citizenId: 'cit-002',
      citizenName: 'Priya Menon',
      resourceType: 'Medical Oxygen',
      bloodGroup: '',
      medicineName: 'Medical Oxygen 50L',
      resourceDetail: '50L Cylinders',
      resource: 'Medical Oxygen (50L)',
      quantity: 1,
      priority: 'High',
      assignedHospital: 'KMC Hospital (Hampankatta & Attavar)',
      distanceKm: 2,
      travelTimeMins: 7,
      allocationStatus: 'Processing',
      status: 'Processing',
      estimatedResponseTime: '7 mins',
      estimatedArrivalTime: '7 mins',
      timestamp: '14 mins ago',
      createdAt: now - 14 * 60000
    },
    {
      id: 'REQ-103',
      patientName: 'Imran Pasha',
      patientLocation: 'Kuntikana, Mangaluru',
      originHospital: 'A.J. Hospital & Research Centre',
      citizenId: 'cit-003',
      citizenName: 'Rahul Verma',
      resourceType: 'ICU Bed',
      bloodGroup: '',
      medicineName: '',
      resourceDetail: 'Adult Critical Care Bed',
      resource: 'ICU Bed (1 Bed)',
      quantity: 1,
      priority: 'High',
      assignedHospital: '',
      distanceKm: 0,
      travelTimeMins: 0,
      allocationStatus: 'Pending',
      status: 'Pending',
      estimatedResponseTime: 'Pending',
      timestamp: '22 mins ago',
      createdAt: now - 22 * 60000
    }
  ];
}

function createInitialSettings() {
  return {
    alpha: 1.0,
    beta: 10.0,
    allowCompatibleBlood: true,
    hmsAutoSync: true,
    lastHmsSync: new Date().toISOString()
  };
}

function createInitialNotifications() {
  return [
    {
      id: 'NOTIF-1',
      type: 'allocation_completed',
      title: 'Allocation Completed · REQ-101',
      message: 'Ramesh Shetty matched to Indiana Hospital & Heart Institute (A+ Blood · 4 mins ETA).',
      timestamp: '5 mins ago',
      createdAt: Date.now() - 5 * 60000,
      read: false,
      severity: 'success',
      audience: ['hospital', 'blood_bank', 'admin', 'citizen'],
      citizenId: 'cit-001',
      targetPage: 'Allocation Queue'
    },
    {
      id: 'NOTIF-2',
      type: 'low_stock',
      title: 'Low ICU & Blood Reserve · Unity Hospital',
      message: 'Unity Hospital ICU beds (5/32) and O- Blood (7 units) are below safe threshold.',
      timestamp: '10 mins ago',
      createdAt: Date.now() - 10 * 60000,
      read: false,
      severity: 'warning',
      audience: ['hospital', 'blood_bank', 'admin'],
      targetPage: 'Inventory'
    }
  ];
}

function createFreshState() {
  const hospitals = createInitialHospitals();
  const inventory = hospitals.flatMap(buildFacilityInventory);
  const requests = createInitialRequests();
  const allocationHistory = [];
  const notifications = createInitialNotifications();
  const settings = createInitialSettings();
  return { hospitals, inventory, requests, allocationHistory, notifications, settings };
}

function loadState() {
  if (process.env.NODE_ENV !== 'test' && fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      if (Array.isArray(parsed.hospitals) && parsed.hospitals.length > 0) {
        return parsed;
      }
    } catch (err) {
      console.warn('[DataStore] Failed to load persisted store, using fresh state:', err.message);
    }
  }
  return createFreshState();
}

const state = loadState();

function persistStore() {
  if (process.env.NODE_ENV === 'test') return;
  try {
    const dir = path.dirname(STORE_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(STORE_FILE, JSON.stringify(state, null, 2));
  } catch (err) {
    console.warn('[DataStore] Persist warning:', err.message);
  }
}

function resetStore() {
  const fresh = createFreshState();
  state.hospitals.splice(0, state.hospitals.length, ...fresh.hospitals);
  state.inventory.splice(0, state.inventory.length, ...fresh.inventory);
  state.requests.splice(0, state.requests.length, ...fresh.requests);
  state.allocationHistory.splice(0, state.allocationHistory.length, ...fresh.allocationHistory);
  state.notifications.splice(0, state.notifications.length, ...fresh.notifications);
  Object.assign(state.settings, fresh.settings);
  persistStore();
  return state;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad((lat2 || 12.87) - (lat1 || 12.87));
  const dLon = toRad((lon2 || 74.85) - (lon1 || 74.85));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1 || 12.87)) * Math.cos(toRad(lat2 || 12.87)) * Math.sin(dLon / 2) ** 2;
  return Math.max(1, Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))));
}

function buildEngineHospitalsPayload() {
  return state.hospitals.map((h) => ({
    id: h.id,
    name: h.name,
    latitude: Number(h.latitude) || 12.87,
    longitude: Number(h.longitude) || 74.85
  }));
}

function buildEngineRoadsPayload() {
  const roads = [];
  const list = state.hospitals;
  for (let i = 0; i < list.length; i++) {
    if (list[i].id <= 7) continue;
    for (let j = 0; j < list.length; j++) {
      if (i === j) continue;
      if (list[j].id > list[i].id) continue;
      const dist = haversineKm(list[i].latitude, list[i].longitude, list[j].latitude, list[j].longitude);
      const tTime = Math.max(3, Math.round(dist * 2.2 + 2));
      roads.push({ from: list[i].id, to: list[j].id, distance: dist, travelTime: tTime });
    }
  }
  return roads;
}

function addRegisteredHospital(payload = {}) {
  const nextId = state.hospitals.reduce((max, h) => Math.max(max, h.id), 0) + 1;
  const name = String(payload.name || '').trim();
  const location = String(payload.location || 'Mangaluru').trim();
  const totalIcu = Math.max(1, Number(payload.icuTotal ?? payload.icuBedsTotal ?? 20));
  const availIcu = Math.max(0, Math.min(totalIcu, Number(payload.icuAvailable ?? payload.icuBedsAvailable ?? 8)));
  const incomingBlood = payload.bloodAvailability || {};

  const bloodAvailability = {};
  const bloodComponents = {};
  BLOOD_GROUPS.forEach((group) => {
    const val = Math.max(0, Number(incomingBlood[group] ?? (group === 'O+' ? 12 : group === 'A+' ? 10 : 6)));
    bloodAvailability[group] = val;
    bloodComponents[group] = {
      'Whole Blood': Math.max(0, Math.round(val * 0.35)),
      'Packed RBC': Math.max(0, Math.round(val * 0.35)),
      Platelets: Math.max(0, Math.round(val * 0.15)),
      Plasma: Math.max(0, val - Math.round(val * 0.35) * 2 - Math.round(val * 0.15))
    };
  });

  const oxygen = Math.max(0, Number(payload.oxygenCylinders ?? 40));
  const ventilators = Math.max(0, Number(payload.ventilators ?? 10));
  const ambTotal = Math.max(1, Number(payload.ambulancesTotal ?? 4));
  const ambAvail = Math.max(0, Math.min(ambTotal, Number(payload.ambulancesAvailable ?? 3)));
  const doctorsAvailable = Math.max(1, Number(payload.doctorsAvailable ?? 16));

  const paracetamol = Math.max(0, Number(payload.paracetamolStock ?? 240));
  const ceftriaxone = Math.max(0, Number(payload.ceftriaxoneStock ?? 140));
  const insulin = Math.max(0, Number(payload.insulinStock ?? 40));

  const latitude = Number(payload.latitude) || 12.8745;
  const longitude = Number(payload.longitude) || 74.8525;

  const newHospital = {
    id: nextId,
    name,
    shortName: payload.shortName ? String(payload.shortName).trim() : name.split(' ').slice(0, 2).join(' '),
    type: payload.type || 'Connected Hospital',
    location,
    latitude,
    longitude,
    distanceKm: haversineKm(12.8729, 74.8492, latitude, longitude),
    status: availIcu >= 6 ? 'Available' : availIcu >= 2 ? 'Busy' : 'Low Stock',
    statusColor: availIcu >= 6 ? 'emerald' : availIcu >= 2 ? 'amber' : 'rose',
    rating: 4.5,
    reviewCount: 1,
    open24x7: true,
    bloodAvailability,
    bloodComponents,
    icuBeds: { total: totalIcu, occupied: Math.max(0, totalIcu - availIcu), available: availIcu },
    equipment: { ventilators, oxygenCylinders: oxygen },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: paracetamol, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: ceftriaxone, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: oxygen, unit: 'cylinders' },
      { name: 'Insulin (Regular)', stock: insulin, unit: 'vials' }
    ],
    ambulances: { total: ambTotal, available: ambAvail },
    doctorsAvailable,
    contact: payload.contact ? String(payload.contact).trim() : FACILITY_CONTACT,
    hmsConnected: true,
    lastHmsSync: new Date().toISOString()
  };

  state.hospitals.push(newHospital);
  const items = buildFacilityInventory(newHospital);
  state.inventory.push(...items);
  persistStore();

  return { hospital: newHospital, inventoryItems: items };
}

/**
 * Converts live backend hospitals/inventory into flat C-engine inventory records
 * so the C DSA binary always allocates against live stock.
 */
function buildEngineInventoryPayload() {
  const records = [];
  state.hospitals.forEach((h) => {
    BLOOD_GROUPS.forEach((group) => {
      records.push({
        key: group,
        hospitalId: h.id,
        hospitalName: h.name,
        stock: h.bloodAvailability[group] || 0,
        maxCapacity: 40,
        isBlood: true,
        isBed: false
      });
    });

    records.push({
      key: 'ICU_BEDS',
      hospitalId: h.id,
      hospitalName: h.name,
      stock: h.icuBeds.available,
      maxCapacity: h.icuBeds.total || 40,
      isBlood: false,
      isBed: true
    });
    records.push({
      key: 'ICU Bed',
      hospitalId: h.id,
      hospitalName: h.name,
      stock: h.icuBeds.available,
      maxCapacity: h.icuBeds.total || 40,
      isBlood: false,
      isBed: true
    });

    (h.medicines || []).forEach((m) => {
      records.push({
        key: m.name,
        hospitalId: h.id,
        hospitalName: h.name,
        stock: m.stock,
        maxCapacity: Math.max(m.stock, 500),
        isBlood: false,
        isBed: false
      });
      const shortKey = m.name.split('(')[0].trim();
      if (shortKey && shortKey !== m.name) {
        records.push({
          key: shortKey,
          hospitalId: h.id,
          hospitalName: h.name,
          stock: m.stock,
          maxCapacity: Math.max(m.stock, 500),
          isBlood: false,
          isBed: false
        });
      }
    });

    if (h.equipment) {
      records.push({
        key: 'Ventilator',
        hospitalId: h.id,
        hospitalName: h.name,
        stock: h.equipment.ventilators,
        maxCapacity: 30,
        isBlood: false,
        isBed: false
      });
      records.push({
        key: 'Medical Oxygen 50L',
        hospitalId: h.id,
        hospitalName: h.name,
        stock: h.equipment.oxygenCylinders,
        maxCapacity: 100,
        isBlood: false,
        isBed: false
      });
      records.push({
        key: 'Medical Oxygen',
        hospitalId: h.id,
        hospitalName: h.name,
        stock: h.equipment.oxygenCylinders,
        maxCapacity: 100,
        isBlood: false,
        isBed: false
      });
    }

    if (h.ambulances) {
      records.push({
        key: 'Ambulance',
        hospitalId: h.id,
        hospitalName: h.name,
        stock: h.ambulances.available,
        maxCapacity: h.ambulances.total || 8,
        isBlood: false,
        isBed: false
      });
    }
  });
  return records;
}

/**
 * Deducts confirmed allocation from backend hospitals & inventory and persists.
 */
function applyStockDeduction(hospitalId, matchedResource, quantity, bloodComponent) {
  const hospital = state.hospitals.find((h) => h.id === hospitalId);
  if (!hospital) return null;

  const qty = Math.max(1, Number(quantity) || 1);
  let previousStock = 0;
  let updatedStock = 0;

  if (BLOOD_GROUPS.includes(matchedResource)) {
    previousStock = hospital.bloodAvailability[matchedResource] || 0;
    updatedStock = Math.max(0, previousStock - qty);
    hospital.bloodAvailability[matchedResource] = updatedStock;

    if (hospital.bloodComponents && hospital.bloodComponents[matchedResource]) {
      const comp = bloodComponent && hospital.bloodComponents[matchedResource][bloodComponent] !== undefined
        ? bloodComponent
        : 'Whole Blood';
      hospital.bloodComponents[matchedResource][comp] = Math.max(
        0,
        (hospital.bloodComponents[matchedResource][comp] || 0) - qty
      );
    }

    const invLine = state.inventory.find(
      (i) => i.hospitalId === hospitalId && i.category === 'Blood' && i.name.startsWith(matchedResource)
    );
    if (invLine) {
      invLine.stock = updatedStock;
      invLine.status = deriveStatus(updatedStock, invLine.minThreshold);
      invLine.lastUpdated = 'Just now';
    }
  } else if (matchedResource === 'ICU_BEDS' || matchedResource === 'ICU Bed') {
    previousStock = hospital.icuBeds.available;
    updatedStock = Math.max(0, previousStock - qty);
    hospital.icuBeds.available = updatedStock;
    hospital.icuBeds.occupied = Math.min(hospital.icuBeds.total, hospital.icuBeds.occupied + qty);

    const invLine = state.inventory.find((i) => i.hospitalId === hospitalId && i.category === 'ICU Beds');
    if (invLine) {
      invLine.stock = updatedStock;
      invLine.status = deriveStatus(updatedStock, invLine.minThreshold);
      invLine.lastUpdated = 'Just now';
    }
  } else if (matchedResource.toLowerCase().includes('ventilator')) {
    previousStock = hospital.equipment.ventilators;
    updatedStock = Math.max(0, previousStock - qty);
    hospital.equipment.ventilators = updatedStock;
    const invLine = state.inventory.find((i) => i.hospitalId === hospitalId && i.category === 'Equipment');
    if (invLine) {
      invLine.stock = updatedStock;
      invLine.status = deriveStatus(updatedStock, invLine.minThreshold);
      invLine.lastUpdated = 'Just now';
    }
  } else if (matchedResource.toLowerCase().includes('oxygen')) {
    previousStock = hospital.equipment.oxygenCylinders;
    updatedStock = Math.max(0, previousStock - qty);
    hospital.equipment.oxygenCylinders = updatedStock;
    const invLine = state.inventory.find((i) => i.hospitalId === hospitalId && i.category === 'Oxygen');
    if (invLine) {
      invLine.stock = updatedStock;
      invLine.status = deriveStatus(updatedStock, invLine.minThreshold);
      invLine.lastUpdated = 'Just now';
    }
  } else if (matchedResource.toLowerCase().includes('ambulance')) {
    previousStock = hospital.ambulances.available;
    updatedStock = Math.max(0, previousStock - qty);
    hospital.ambulances.available = updatedStock;
    const invLine = state.inventory.find((i) => i.hospitalId === hospitalId && i.category === 'Ambulances');
    if (invLine) {
      invLine.stock = updatedStock;
      invLine.status = deriveStatus(updatedStock, invLine.minThreshold);
      invLine.lastUpdated = 'Just now';
    }
  } else {
    const med = (hospital.medicines || []).find(
      (m) => m.name.toLowerCase().includes(matchedResource.toLowerCase()) ||
             matchedResource.toLowerCase().includes(m.name.split('(')[0].trim().toLowerCase())
    );
    if (med) {
      previousStock = med.stock;
      updatedStock = Math.max(0, previousStock - qty);
      med.stock = updatedStock;
    }
    const invLine = state.inventory.find(
      (i) => i.hospitalId === hospitalId && i.category === 'Medicine' &&
             i.name.toLowerCase().includes(matchedResource.split('(')[0].trim().toLowerCase())
    );
    if (invLine) {
      invLine.stock = updatedStock;
      invLine.status = deriveStatus(updatedStock, invLine.minThreshold);
      invLine.lastUpdated = 'Just now';
    }
  }

  persistStore();
  return { previousStock, updatedStock };
}

const DEFAULT_HOSPITAL = state.hospitals[0].name;

module.exports = {
  BLOOD_GROUPS,
  hospitals: state.hospitals,
  inventory: state.inventory,
  requests: state.requests,
  allocationHistory: state.allocationHistory,
  notifications: state.notifications,
  settings: state.settings,
  DEFAULT_HOSPITAL,
  deriveStatus,
  persistStore,
  resetStore,
  buildEngineInventoryPayload,
  buildEngineHospitalsPayload,
  buildEngineRoadsPayload,
  addRegisteredHospital,
  applyStockDeduction
};
