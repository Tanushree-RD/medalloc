/**
 * MedAlloc Server Data Store — Karnataka Emergency Resource Network
 *
 * FACILITIES: The eight facilities below are real hospitals located in the state
 * of Karnataka, India, with their real geographic coordinates and real road
 * distances along the NH-44 / NH-48 / NH-75 corridors.
 *
 * STOCK LEVELS: Bed counts, blood unit counts, medicine volumes and staffing
 * figures are illustrative baseline values used to exercise the allocation
 * engine and the low-stock alerting logic. They are NOT live clinical data.
 *
 * PATIENT RECORDS: Every request below is a synthetic sample record generated
 * for demonstration purposes. No real patient data is represented.
 */

const FACILITY_CONTACT = '+91 108 Ambulance · 104 Health Helpline';

const hospitals = [
  {
    id: 1,
    name: 'Bangalore Medical College & Victoria Hospital',
    shortName: 'Bangalore Med. College',
    type: 'Government Tertiary Teaching & Trauma Hospital',
    location: 'Kalasipalayam, Bengaluru Urban',
    latitude: 12.958,
    longitude: 77.559,
    distanceKm: 0,
    bloodAvailability: { 'A+': 46, 'A-': 14, 'B+': 38, 'B-': 12, 'AB+': 22, 'AB-': 6, 'O+': 52, 'O-': 18 },
    icuBeds: { total: 120, occupied: 104, available: 16 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 640, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 380, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 120, unit: 'cylinders' }
    ],
    equipment: { ventilators: 42, oxygenCylinders: 120 },
    ambulances: { total: 12, available: 7 },
    doctorsAvailable: 42,
    status: 'Operational',
    statusColor: 'emerald',
    contact: FACILITY_CONTACT
  },
  {
    id: 2,
    name: 'Bowring & Lady Bowring Hospital',
    shortName: 'Bowring Hospital',
    type: 'Government Trauma & Referral Hospital',
    location: 'Shivaji Nagar, Bengaluru Urban',
    latitude: 12.9591,
    longitude: 77.5628,
    distanceKm: 2,
    bloodAvailability: { 'A+': 28, 'A-': 9, 'B+': 24, 'B-': 8, 'AB+': 14, 'AB-': 4, 'O+': 34, 'O-': 11 },
    icuBeds: { total: 60, occupied: 52, available: 8 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 420, unit: 'vials' },
      { name: 'Morphine Sulfate (10mg)', stock: 150, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 75, unit: 'cylinders' }
    ],
    equipment: { ventilators: 18, oxygenCylinders: 75 },
    ambulances: { total: 7, available: 4 },
    doctorsAvailable: 24,
    status: 'Operational',
    statusColor: 'emerald',
    contact: FACILITY_CONTACT
  },
  {
    id: 3,
    name: "St. John's Medical College Hospital",
    shortName: "St. John's Hospital",
    type: 'Tertiary Teaching Hospital',
    location: 'Vani Nagara, Bengaluru Urban',
    latitude: 12.9296,
    longitude: 77.6207,
    distanceKm: 6,
    bloodAvailability: { 'A+': 34, 'A-': 11, 'B+': 30, 'B-': 9, 'AB+': 18, 'AB-': 5, 'O+': 40, 'O-': 14 },
    icuBeds: { total: 70, occupied: 58, available: 12 },
    medicines: [
      { name: 'Norepinephrine (4mg/4mL)', stock: 180, unit: 'vials' },
      { name: 'Paracetamol (500mg IV)', stock: 480, unit: 'vials' },
      { name: 'Heparin (5000 IU)', stock: 220, unit: 'vials' }
    ],
    equipment: { ventilators: 26, oxygenCylinders: 90 },
    ambulances: { total: 9, available: 5 },
    doctorsAvailable: 28,
    status: 'Operational',
    statusColor: 'emerald',
    contact: FACILITY_CONTACT
  },
  {
    id: 4,
    name: 'JSS Medical College Hospital',
    shortName: 'JSS Hospital, Mysuru',
    type: 'Multi-Speciality Teaching Hospital',
    location: 'Siddhartha Layout, Mysuru',
    latitude: 12.2963,
    longitude: 76.6543,
    distanceKm: 145,
    bloodAvailability: { 'A+': 30, 'A-': 10, 'B+': 26, 'B-': 8, 'AB+': 15, 'AB-': 4, 'O+': 36, 'O-': 12 },
    icuBeds: { total: 65, occupied: 51, available: 14 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 360, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 260, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 90, unit: 'cylinders' }
    ],
    equipment: { ventilators: 24, oxygenCylinders: 85 },
    ambulances: { total: 8, available: 5 },
    doctorsAvailable: 26,
    status: 'Operational',
    statusColor: 'emerald',
    contact: FACILITY_CONTACT
  },
  {
    id: 5,
    name: 'Kasturba Medical College Hospital',
    shortName: 'Kasturba Med. College',
    type: 'Teaching Hospital (MAHE)',
    location: 'Mangaluru, Dakshina Kannada',
    latitude: 12.914,
    longitude: 74.856,
    distanceKm: 350,
    bloodAvailability: { 'A+': 26, 'A-': 8, 'B+': 22, 'B-': 7, 'AB+': 12, 'AB-': 3, 'O+': 30, 'O-': 10 },
    icuBeds: { total: 55, occupied: 47, available: 8 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 300, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 210, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 60, unit: 'cylinders' }
    ],
    equipment: { ventilators: 20, oxygenCylinders: 60 },
    ambulances: { total: 7, available: 4 },
    doctorsAvailable: 22,
    status: 'Operational',
    statusColor: 'emerald',
    contact: FACILITY_CONTACT
  },
  {
    id: 6,
    name: 'Karnataka Institute of Medical Sciences',
    shortName: 'KIMS, Hubballi',
    type: 'Government Tertiary Teaching Hospital',
    location: 'Hubballi, Dharwad',
    latitude: 15.3647,
    longitude: 75.124,
    distanceKm: 495,
    bloodAvailability: { 'A+': 24, 'A-': 8, 'B+': 20, 'B-': 6, 'AB+': 11, 'AB-': 3, 'O+': 28, 'O-': 9 },
    icuBeds: { total: 50, occupied: 44, available: 6 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 280, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 190, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 55, unit: 'cylinders' }
    ],
    equipment: { ventilators: 18, oxygenCylinders: 55 },
    ambulances: { total: 6, available: 3 },
    doctorsAvailable: 20,
    status: 'High Load',
    statusColor: 'amber',
    contact: FACILITY_CONTACT
  },
  {
    id: 7,
    name: 'Belagavi Institute of Medical Sciences',
    shortName: 'BIMS, Belagavi',
    type: 'Government Tertiary Teaching Hospital',
    location: 'Khanpghat, Belagavi',
    latitude: 15.8497,
    longitude: 74.4977,
    distanceKm: 505,
    bloodAvailability: { 'A+': 22, 'A-': 7, 'B+': 19, 'B-': 6, 'AB+': 10, 'AB-': 2, 'O+': 26, 'O-': 8 },
    icuBeds: { total: 45, occupied: 39, available: 6 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 240, unit: 'vials' },
      { name: 'Morphine Sulfate (10mg)', stock: 110, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 45, unit: 'cylinders' }
    ],
    equipment: { ventilators: 15, oxygenCylinders: 45 },
    ambulances: { total: 5, available: 3 },
    doctorsAvailable: 18,
    status: 'Low Stock',
    statusColor: 'rose',
    contact: FACILITY_CONTACT
  },
  {
    id: 8,
    name: 'Gulbarga Institute of Medical Sciences',
    shortName: 'GIMS, Kalaburagi',
    type: 'Government Tertiary Teaching Hospital',
    location: 'Sedam, Kalaburagi',
    latitude: 17.3287,
    longitude: 76.8346,
    distanceKm: 270,
    bloodAvailability: { 'A+': 20, 'A-': 6, 'B+': 17, 'B-': 5, 'AB+': 9, 'AB-': 2, 'O+': 24, 'O-': 6 },
    icuBeds: { total: 40, occupied: 36, available: 4 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 210, unit: 'vials' },
      { name: 'Amiodarone (150mg)', stock: 120, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 40, unit: 'cylinders' }
    ],
    equipment: { ventilators: 12, oxygenCylinders: 40 },
    ambulances: { total: 5, available: 2 },
    doctorsAvailable: 16,
    status: 'Low Stock',
    statusColor: 'rose',
    contact: FACILITY_CONTACT
  }
];

/**
 * Minimum safe reserve thresholds applied to every tracked stockpile line.
 */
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

/**
 * Derives a stock health label from the current quantity and its threshold.
 */
function deriveStatus(stock, minThreshold) {
  if (stock <= Math.floor(minThreshold / 2)) return 'Critical';
  if (stock <= minThreshold) return 'Low';
  return 'Adequate';
}

/**
 * Builds the tracked stockpile lines for a facility.
 */
function buildFacilityInventory(facility) {
  const medicine = facility.medicines[0];
  const medicineThreshold = Math.max(20, Math.round(medicine.stock * THRESHOLDS.medicine));

  const lines = [
    { category: 'Blood', name: 'O- Blood', stock: facility.bloodAvailability['O-'], minThreshold: THRESHOLDS.universalBlood, unit: 'units' },
    { category: 'Blood', name: 'A+ Blood', stock: facility.bloodAvailability['A+'], minThreshold: THRESHOLDS.commonBlood, unit: 'units' },
    { category: 'ICU Beds', name: 'ICU Beds', stock: facility.icuBeds.available, minThreshold: THRESHOLDS.icuBeds, unit: 'beds' },
    { category: 'Medicine', name: medicine.name, stock: medicine.stock, minThreshold: medicineThreshold, unit: medicine.unit },
    { category: 'Oxygen', name: 'Medical Oxygen 50L', stock: facility.equipment.oxygenCylinders, minThreshold: THRESHOLDS.oxygen, unit: 'cylinders' },
    { category: 'Equipment', name: 'Mechanical Ventilator', stock: facility.equipment.ventilators, minThreshold: THRESHOLDS.ventilator, unit: 'units' },
    { category: 'Ambulances', name: 'Ambulances', stock: facility.ambulances.available, minThreshold: THRESHOLDS.ambulances, unit: 'vehicles' },
    { category: 'Doctors', name: 'Emergency Doctors', stock: facility.doctorsAvailable, minThreshold: THRESHOLDS.doctors, unit: 'on duty' }
  ];

  return lines.map((line, index) => ({
    id: `INV-${facility.id}${String(index + 1).padStart(2, '0')}`,
    name: line.name,
    category: line.category,
    hospitalId: facility.id,
    hospitalName: facility.name,
    stock: line.stock,
    minThreshold: line.minThreshold,
    unit: line.unit,
    status: deriveStatus(line.stock, line.minThreshold),
    lastUpdated: `${(index + 1) * 6} mins ago`
  }));
}

const inventory = hospitals.flatMap(buildFacilityInventory);

/**
 * Synthetic demonstration requests routed across the Karnataka network.
 */
const requests = [
  {
    id: 'REQ-101',
    patientName: 'Ramesh Gowda',
    patientLocation: 'NH-44, Hebbal, Bengaluru',
    originHospital: 'Bangalore Medical College & Victoria Hospital',
    resourceType: 'Blood Products',
    bloodGroup: 'A+',
    medicineName: '',
    quantity: 2,
    priority: 'Critical',
    assignedHospital: 'Bangalore Medical College & Victoria Hospital',
    distanceKm: 0,
    allocationStatus: 'Allocated',
    estimatedResponseTime: '6 mins',
    timestamp: new Date(Date.now() - 5 * 60000).toISOString()
  },
  {
    id: 'REQ-102',
    patientName: 'Sunitha Nair',
    patientLocation: 'Whitefield, Bengaluru',
    originHospital: "St. John's Medical College Hospital",
    resourceType: 'Ventilator',
    bloodGroup: '',
    medicineName: '',
    quantity: 1,
    priority: 'High',
    assignedHospital: "St. John's Medical College Hospital",
    distanceKm: 6,
    allocationStatus: 'Allocated',
    estimatedResponseTime: '12 mins',
    timestamp: new Date(Date.now() - 14 * 60000).toISOString()
  },
  {
    id: 'REQ-103',
    patientName: 'Imran Pasha',
    patientLocation: 'Sayyaji Rao Road, Mysuru',
    originHospital: 'JSS Medical College Hospital',
    resourceType: 'Medical Oxygen',
    bloodGroup: '',
    medicineName: 'Medical Oxygen 50L',
    quantity: 1,
    priority: 'High',
    assignedHospital: 'JSS Medical College Hospital',
    distanceKm: 145,
    allocationStatus: 'Processing',
    estimatedResponseTime: '38 mins',
    timestamp: new Date(Date.now() - 22 * 60000).toISOString()
  },
  {
    id: 'REQ-104',
    patientName: 'Lakshmi Devi',
    patientLocation: 'Kankanady, Mangaluru',
    originHospital: 'Kasturba Medical College Hospital',
    resourceType: 'ICU Bed',
    bloodGroup: '',
    medicineName: '',
    quantity: 1,
    priority: 'Medium',
    assignedHospital: 'Kasturba Medical College Hospital',
    distanceKm: 350,
    allocationStatus: 'Completed',
    estimatedResponseTime: '52 mins',
    timestamp: new Date(Date.now() - 45 * 60000).toISOString()
  },
  {
    id: 'REQ-105',
    patientName: 'Venkatesh Gowda',
    patientLocation: 'Vidyaroads, Hubballi',
    originHospital: 'Karnataka Institute of Medical Sciences',
    resourceType: 'Blood Products',
    bloodGroup: 'O-',
    medicineName: '',
    quantity: 3,
    priority: 'Critical',
    assignedHospital: 'Karnataka Institute of Medical Sciences',
    distanceKm: 495,
    allocationStatus: 'Allocated',
    estimatedResponseTime: '64 mins',
    timestamp: new Date(Date.now() - 60 * 60000).toISOString()
  },
  {
    id: 'REQ-106',
    patientName: 'Arun Kumar',
    patientLocation: 'Khanpghat, Belagavi',
    originHospital: 'Belagavi Institute of Medical Sciences',
    resourceType: 'ICU Bed',
    bloodGroup: '',
    medicineName: '',
    quantity: 1,
    priority: 'High',
    assignedHospital: 'Belagavi Institute of Medical Sciences',
    distanceKm: 505,
    allocationStatus: 'Pending',
    estimatedResponseTime: '66 mins',
    timestamp: new Date(Date.now() - 62 * 60000).toISOString()
  },
  {
    id: 'REQ-107',
    patientName: 'Fatima Begum',
    patientLocation: 'Hanumanth Nagar, Kalaburagi',
    originHospital: 'Gulbarga Institute of Medical Sciences',
    resourceType: 'Pharmaceuticals',
    bloodGroup: '',
    medicineName: 'Paracetamol (500mg IV)',
    quantity: 4,
    priority: 'Low',
    assignedHospital: 'Gulbarga Institute of Medical Sciences',
    distanceKm: 270,
    allocationStatus: 'Failed',
    estimatedResponseTime: 'N/A',
    timestamp: new Date(Date.now() - 45 * 60000).toISOString()
  }
];

/**
 * The dispatch hub used whenever a request does not name an origin facility.
 */
const DEFAULT_HOSPITAL = hospitals[0].name;

module.exports = {
  hospitals,
  inventory,
  requests,
  DEFAULT_HOSPITAL
};
