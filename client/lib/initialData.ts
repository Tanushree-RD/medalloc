/**
 * MedAlloc Seed Dataset — Karnataka Emergency Resource Network
 *
 * FACILITIES: The eight facilities below are real hospitals located in the state
 * of Karnataka, India, with their real geographic coordinates and real road
 * distances along NH-44 / NH-48 / NH-75 corridors.
 *
 * STOCK LEVELS: Bed counts, blood unit counts, medicine volumes and staffing
 * figures are illustrative baseline values used to exercise the allocation
 * engine and the low-stock alerting logic. They are NOT live clinical data.
 *
 * PATIENT RECORDS: Every request, allocation and notification below is a
 * synthetic sample record generated for demonstration purposes. No real patient
 * data is represented.
 */

import {
  Hospital,
  InventoryItem,
  EmergencyRequest,
  AllocationHistoryItem,
  NotificationItem,
  Settings,
} from './types';

interface FacilitySeed {
  id: number;
  name: string;
  shortName: string;
  type: string;
  location: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  status: Hospital['status'];
  statusColor: string;
  bloodAvailability: Record<string, number>;
  icuBeds: { total: number; occupied: number; available: number };
  equipment: { ventilators: number; oxygenCylinders: number };
  medicines: Array<{ name: string; stock: number; unit: string }>;
  ambulances: { total: number; available: number };
  doctorsAvailable: number;
}

/**
 * Public emergency / health helpline numbers operational across Karnataka.
 */
const FACILITY_CONTACT = '+91 108 Ambulance · 104 Health Helpline';

/**
 * The coordinated Karnataka network. Node #1 (Bangalore Medical College &
 * Victoria Hospital) acts as the dispatch hub; all road distances are measured
 * from it.
 */
export const KARNATAKA_FACILITIES: FacilitySeed[] = [
  {
    id: 1,
    name: 'Bangalore Medical College & Victoria Hospital',
    shortName: 'Bangalore Med. College',
    type: 'Government Tertiary Teaching & Trauma Hospital',
    location: 'Kalasipalayam, Bengaluru Urban',
    latitude: 12.958,
    longitude: 77.559,
    distanceKm: 0,
    status: 'Available',
    statusColor: 'emerald',
    bloodAvailability: { 'A+': 46, 'A-': 14, 'B+': 38, 'B-': 12, 'AB+': 22, 'AB-': 6, 'O+': 52, 'O-': 18 },
    icuBeds: { total: 120, occupied: 104, available: 16 },
    equipment: { ventilators: 42, oxygenCylinders: 120 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 640, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 380, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 120, unit: 'cylinders' },
    ],
    ambulances: { total: 12, available: 7 },
    doctorsAvailable: 42,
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
    status: 'Busy',
    statusColor: 'amber',
    bloodAvailability: { 'A+': 28, 'A-': 9, 'B+': 24, 'B-': 8, 'AB+': 14, 'AB-': 4, 'O+': 34, 'O-': 11 },
    icuBeds: { total: 60, occupied: 52, available: 8 },
    equipment: { ventilators: 18, oxygenCylinders: 75 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 420, unit: 'vials' },
      { name: 'Morphine Sulfate (10mg)', stock: 150, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 75, unit: 'cylinders' },
    ],
    ambulances: { total: 7, available: 4 },
    doctorsAvailable: 24,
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
    status: 'Available',
    statusColor: 'emerald',
    bloodAvailability: { 'A+': 34, 'A-': 11, 'B+': 30, 'B-': 9, 'AB+': 18, 'AB-': 5, 'O+': 40, 'O-': 14 },
    icuBeds: { total: 70, occupied: 58, available: 12 },
    equipment: { ventilators: 26, oxygenCylinders: 90 },
    medicines: [
      { name: 'Norepinephrine (4mg/4mL)', stock: 180, unit: 'vials' },
      { name: 'Paracetamol (500mg IV)', stock: 480, unit: 'vials' },
      { name: 'Heparin (5000 IU)', stock: 220, unit: 'vials' },
    ],
    ambulances: { total: 9, available: 5 },
    doctorsAvailable: 28,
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
    status: 'Available',
    statusColor: 'emerald',
    bloodAvailability: { 'A+': 30, 'A-': 10, 'B+': 26, 'B-': 8, 'AB+': 15, 'AB-': 4, 'O+': 36, 'O-': 12 },
    icuBeds: { total: 65, occupied: 51, available: 14 },
    equipment: { ventilators: 24, oxygenCylinders: 85 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 360, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 260, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 90, unit: 'cylinders' },
    ],
    ambulances: { total: 8, available: 5 },
    doctorsAvailable: 26,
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
    status: 'Available',
    statusColor: 'emerald',
    bloodAvailability: { 'A+': 26, 'A-': 8, 'B+': 22, 'B-': 7, 'AB+': 12, 'AB-': 3, 'O+': 30, 'O-': 10 },
    icuBeds: { total: 55, occupied: 47, available: 8 },
    equipment: { ventilators: 20, oxygenCylinders: 60 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 300, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 210, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 60, unit: 'cylinders' },
    ],
    ambulances: { total: 7, available: 4 },
    doctorsAvailable: 22,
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
    status: 'Busy',
    statusColor: 'amber',
    bloodAvailability: { 'A+': 24, 'A-': 8, 'B+': 20, 'B-': 6, 'AB+': 11, 'AB-': 3, 'O+': 28, 'O-': 9 },
    icuBeds: { total: 50, occupied: 44, available: 6 },
    equipment: { ventilators: 18, oxygenCylinders: 55 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 280, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 190, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 55, unit: 'cylinders' },
    ],
    ambulances: { total: 6, available: 3 },
    doctorsAvailable: 20,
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
    status: 'Low Stock',
    statusColor: 'rose',
    bloodAvailability: { 'A+': 22, 'A-': 7, 'B+': 19, 'B-': 6, 'AB+': 10, 'AB-': 2, 'O+': 26, 'O-': 8 },
    icuBeds: { total: 45, occupied: 39, available: 6 },
    equipment: { ventilators: 15, oxygenCylinders: 45 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 240, unit: 'vials' },
      { name: 'Morphine Sulfate (10mg)', stock: 110, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 45, unit: 'cylinders' },
    ],
    ambulances: { total: 5, available: 3 },
    doctorsAvailable: 18,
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
    status: 'Low Stock',
    statusColor: 'rose',
    bloodAvailability: { 'A+': 20, 'A-': 6, 'B+': 17, 'B-': 5, 'AB+': 9, 'AB-': 2, 'O+': 24, 'O-': 6 },
    icuBeds: { total: 40, occupied: 36, available: 4 },
    equipment: { ventilators: 12, oxygenCylinders: 40 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 210, unit: 'vials' },
      { name: 'Amiodarone (150mg)', stock: 120, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 40, unit: 'cylinders' },
    ],
    ambulances: { total: 5, available: 2 },
    doctorsAvailable: 16,
  },
];

export const INITIAL_HOSPITALS: Hospital[] = KARNATAKA_FACILITIES.map((facility) => ({
  id: facility.id,
  name: facility.name,
  shortName: facility.shortName,
  type: facility.type,
  location: facility.location,
  latitude: facility.latitude,
  longitude: facility.longitude,
  distanceKm: facility.distanceKm,
  status: facility.status,
  statusColor: facility.statusColor,
  contact: FACILITY_CONTACT,
  bloodAvailability: facility.bloodAvailability,
  icuBeds: facility.icuBeds,
  medicines: facility.medicines,
  ambulances: facility.ambulances,
  doctorsAvailable: facility.doctorsAvailable,
}));

/**
 * Minimum safe reserve thresholds applied to every tracked stockpile line.
 */
const THRESHOLDS = {
  universalBlood: 12,
  commonBlood: 12,
  icuBeds: 8,
  medicine: 0.15, // fraction of current stock
  oxygen: 20,
  ventilator: 5,
  ambulances: 2,
  doctors: 6,
};

/**
 * Derives a stock health label from the current quantity and its threshold.
 */
function deriveStatus(stock: number, minThreshold: number): InventoryItem['status'] {
  if (stock <= Math.floor(minThreshold / 2)) return 'Critical';
  if (stock <= minThreshold) return 'Low';
  return 'Adequate';
}

/**
 * Builds the tracked stockpile lines for a facility.
 */
function buildFacilityInventory(facility: FacilitySeed): InventoryItem[] {
  const medicine = facility.medicines[0];
  const medicineThreshold = Math.max(20, Math.round(medicine.stock * THRESHOLDS.medicine));

  const lines: Array<Omit<InventoryItem, 'id' | 'status' | 'lastUpdated'>> = [
    {
      hospitalId: facility.id,
      hospitalName: facility.name,
      category: 'Blood',
      name: 'O- Blood',
      stock: facility.bloodAvailability['O-'],
      minThreshold: THRESHOLDS.universalBlood,
      unit: 'units',
    },
    {
      hospitalId: facility.id,
      hospitalName: facility.name,
      category: 'Blood',
      name: 'A+ Blood',
      stock: facility.bloodAvailability['A+'],
      minThreshold: THRESHOLDS.commonBlood,
      unit: 'units',
    },
    {
      hospitalId: facility.id,
      hospitalName: facility.name,
      category: 'ICU Beds',
      name: 'ICU Beds',
      stock: facility.icuBeds.available,
      minThreshold: THRESHOLDS.icuBeds,
      unit: 'beds',
    },
    {
      hospitalId: facility.id,
      hospitalName: facility.name,
      category: 'Medicine',
      name: medicine.name,
      stock: medicine.stock,
      minThreshold: medicineThreshold,
      unit: medicine.unit,
    },
    {
      hospitalId: facility.id,
      hospitalName: facility.name,
      category: 'Oxygen',
      name: 'Medical Oxygen 50L',
      stock: facility.equipment.oxygenCylinders,
      minThreshold: THRESHOLDS.oxygen,
      unit: 'cylinders',
    },
    {
      hospitalId: facility.id,
      hospitalName: facility.name,
      category: 'Equipment',
      name: 'Mechanical Ventilator',
      stock: facility.equipment.ventilators,
      minThreshold: THRESHOLDS.ventilator,
      unit: 'units',
    },
    {
      hospitalId: facility.id,
      hospitalName: facility.name,
      category: 'Ambulances',
      name: 'Ambulances',
      stock: facility.ambulances.available,
      minThreshold: THRESHOLDS.ambulances,
      unit: 'vehicles',
    },
    {
      hospitalId: facility.id,
      hospitalName: facility.name,
      category: 'Doctors',
      name: 'Emergency Doctors',
      stock: facility.doctorsAvailable,
      minThreshold: THRESHOLDS.doctors,
      unit: 'on duty',
    },
  ];

  return lines.map((line, index) => ({
    ...line,
    id: `INV-${facility.id}${String(index + 1).padStart(2, '0')}`,
    status: deriveStatus(line.stock, line.minThreshold),
    lastUpdated: `${(index + 1) * 6} mins ago`,
  }));
}

export const INITIAL_INVENTORY: InventoryItem[] = KARNATAKA_FACILITIES.flatMap(buildFacilityInventory);

/**
 * Synthetic demonstration requests routed across the Karnataka network.
 */
export const INITIAL_REQUESTS: EmergencyRequest[] = [
  {
    id: 'REQ-101',
    patientName: 'Ramesh Gowda',
    patientAge: 46,
    patientGender: 'M',
    patientLocation: 'NH-44, Hebbal, Bengaluru',
    originHospital: 'Bangalore Medical College & Victoria Hospital',
    resourceType: 'Blood Products',
    resourceDetail: 'A+',
    resource: 'A+ Blood (2 Units)',
    quantity: 2,
    priority: 'Critical',
    assignedHospital: 'Bangalore Medical College & Victoria Hospital',
    distanceKm: 0,
    estimatedArrivalTime: '6 mins',
    allocationId: 'ALC-4819',
    status: 'Allocated',
    timestamp: '5 mins ago',
    createdAt: Date.now() - 5 * 60 * 1000,
    emergencyReason: 'Acute traumatic haemorrhage requiring emergent transfusion.',
  },
  {
    id: 'REQ-102',
    patientName: 'Sunitha Nair',
    patientAge: 34,
    patientGender: 'F',
    patientLocation: 'Whitefield, Bengaluru',
    originHospital: "St. John's Medical College Hospital",
    resourceType: 'Ventilator',
    resourceDetail: 'Mechanical Ventilator',
    resource: 'Mechanical Ventilator (1 Unit)',
    quantity: 1,
    priority: 'High',
    assignedHospital: "St. John's Medical College Hospital",
    distanceKm: 6,
    estimatedArrivalTime: '12 mins',
    allocationId: 'ALC-4820',
    status: 'Allocated',
    timestamp: '14 mins ago',
    createdAt: Date.now() - 14 * 60 * 1000,
    emergencyReason: 'Severe respiratory distress with oxygen saturation falling below 82%.',
  },
  {
    id: 'REQ-103',
    patientName: 'Imran Pasha',
    patientAge: 58,
    patientGender: 'M',
    patientLocation: 'Sayyaji Rao Road, Mysuru',
    originHospital: 'JSS Medical College Hospital',
    resourceType: 'Medical Oxygen',
    resourceDetail: '50L Cylinders',
    resource: 'Medical Oxygen (50L)',
    quantity: 1,
    priority: 'High',
    assignedHospital: 'JSS Medical College Hospital',
    distanceKm: 145,
    estimatedArrivalTime: '38 mins',
    status: 'Processing',
    timestamp: '22 mins ago',
    createdAt: Date.now() - 22 * 60 * 1000,
    emergencyReason: 'Chronic pulmonary failure in transit needing supplemental high-flow gas.',
  },
  {
    id: 'REQ-104',
    patientName: 'Lakshmi Devi',
    patientAge: 29,
    patientGender: 'F',
    patientLocation: 'Kankanady, Mangaluru',
    originHospital: 'Kasturba Medical College Hospital',
    resourceType: 'ICU Bed',
    resourceDetail: 'Adult ICU Bed',
    resource: 'ICU Bed (1 Bed)',
    quantity: 1,
    priority: 'Medium',
    assignedHospital: 'Kasturba Medical College Hospital',
    distanceKm: 350,
    estimatedArrivalTime: '52 mins',
    allocationId: 'ALC-4815',
    status: 'Completed',
    timestamp: '45 mins ago',
    createdAt: Date.now() - 45 * 60 * 1000,
    emergencyReason: 'Post-operative monitoring following emergency caesarean section.',
  },
  {
    id: 'REQ-105',
    patientName: 'Venkatesh Gowda',
    patientAge: 62,
    patientGender: 'M',
    patientLocation: 'Vidyaroads, Hubballi',
    originHospital: 'Karnataka Institute of Medical Sciences',
    resourceType: 'Blood Products',
    resourceDetail: 'O-',
    resource: 'O- Blood (3 Units)',
    quantity: 3,
    priority: 'Critical',
    assignedHospital: 'Karnataka Institute of Medical Sciences',
    distanceKm: 495,
    estimatedArrivalTime: '64 mins',
    allocationId: 'ALC-4812',
    status: 'Allocated',
    timestamp: '1 hour ago',
    createdAt: Date.now() - 60 * 60 * 1000,
    emergencyReason: 'Ruptured abdominal aortic aneurysm during emergency surgery.',
  },
  {
    id: 'REQ-106',
    patientName: 'Arun Kumar',
    patientAge: 38,
    patientGender: 'M',
    patientLocation: 'Khanpghat, Belagavi',
    originHospital: 'Belagavi Institute of Medical Sciences',
    resourceType: 'ICU Bed',
    resourceDetail: 'Adult ICU Bed',
    resource: 'ICU Bed (1 Bed)',
    quantity: 1,
    priority: 'High',
    status: 'Pending',
    timestamp: 'Just now',
    createdAt: Date.now() - 2 * 60 * 1000,
    emergencyReason: 'Polytrauma admission awaiting critical care bed confirmation.',
  },
  {
    id: 'REQ-107',
    patientName: 'Fatima Begum',
    patientAge: 51,
    patientGender: 'F',
    patientLocation: 'Hanumanth Nagar, Kalaburagi',
    originHospital: 'Gulbarga Institute of Medical Sciences',
    resourceType: 'Pharmaceuticals',
    resourceDetail: 'Paracetamol (500mg IV)',
    resource: 'Paracetamol (500mg IV)',
    quantity: 4,
    priority: 'Low',
    status: 'Pending',
    timestamp: 'Just now',
    createdAt: Date.now() - 1 * 60 * 1000,
    emergencyReason: 'Severe pyrexia management in the triage observation ward.',
  },
];

export const INITIAL_ALLOCATION_HISTORY: AllocationHistoryItem[] = [
  {
    id: 'ALC-4819',
    requestId: 'REQ-101',
    patient: 'Ramesh Gowda',
    hospital: 'Bangalore Medical College & Victoria Hospital',
    resource: 'A+ Blood (2 Units)',
    quantity: 2,
    priority: 'Critical',
    distance: 0,
    estimatedArrivalTime: '6 mins',
    timestamp: '10:42 AM',
    createdAt: Date.now() - 5 * 60 * 1000,
    status: 'Allocated',
    reasonSelected: 'Lowest transit distance with guaranteed reserve.',
  },
  {
    id: 'ALC-4820',
    requestId: 'REQ-102',
    patient: 'Sunitha Nair',
    hospital: "St. John's Medical College Hospital",
    resource: 'Mechanical Ventilator (1 Unit)',
    quantity: 1,
    priority: 'High',
    distance: 6,
    estimatedArrivalTime: '12 mins',
    timestamp: '10:33 AM',
    createdAt: Date.now() - 14 * 60 * 1000,
    status: 'Allocated',
    reasonSelected: 'Facility holding verified on-site ventilator stockpile.',
  },
  {
    id: 'ALC-4815',
    requestId: 'REQ-104',
    patient: 'Lakshmi Devi',
    hospital: 'Kasturba Medical College Hospital',
    resource: 'ICU Bed (1 Bed)',
    quantity: 1,
    priority: 'Medium',
    distance: 350,
    estimatedArrivalTime: '52 mins',
    timestamp: '10:02 AM',
    createdAt: Date.now() - 45 * 60 * 1000,
    status: 'Completed',
    reasonSelected: 'Optimal available critical bed capacity in regional grid.',
  },
  {
    id: 'ALC-4812',
    requestId: 'REQ-105',
    patient: 'Venkatesh Gowda',
    hospital: 'Karnataka Institute of Medical Sciences',
    resource: 'O- Blood (3 Units)',
    quantity: 3,
    priority: 'Critical',
    distance: 495,
    estimatedArrivalTime: '64 mins',
    timestamp: '09:47 AM',
    createdAt: Date.now() - 60 * 60 * 1000,
    status: 'Allocated',
    reasonSelected: 'Adequate universal donor reserve matched for trauma surgery.',
  },
  {
    id: 'ALC-4808',
    requestId: 'REQ-096',
    patient: 'Harish Bhat',
    hospital: 'Bowring & Lady Bowring Hospital',
    resource: 'ICU Bed (1 Bed)',
    quantity: 1,
    priority: 'Critical',
    distance: 2,
    estimatedArrivalTime: '5 mins',
    timestamp: '08:55 AM',
    createdAt: Date.now() - 110 * 60 * 1000,
    status: 'Completed',
    reasonSelected: 'Immediate emergency intake bed reserved.',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'NOTIF-01',
    type: 'low_stock',
    title: 'Low O- Blood Reserve Alert',
    message: 'Gulbarga Institute of Medical Sciences: O- Blood reserve dropped to only 6 units remaining.',
    timestamp: '3 mins ago',
    createdAt: Date.now() - 3 * 60 * 1000,
    read: false,
    severity: 'critical',
    targetPage: 'Inventory',
  },
  {
    id: 'NOTIF-02',
    type: 'allocation_completed',
    title: 'Allocation Completed',
    message: 'Ramesh Gowda matched to Bangalore Medical College & Victoria Hospital for 2 units of A+ Blood.',
    timestamp: '5 mins ago',
    createdAt: Date.now() - 5 * 60 * 1000,
    read: false,
    severity: 'success',
    targetPage: 'Emergency Requests',
  },
  {
    id: 'NOTIF-03',
    type: 'low_stock',
    title: 'ICU Capacity Warning',
    message: 'Gulbarga Institute of Medical Sciences has only 4 remaining ICU beds available.',
    timestamp: '15 mins ago',
    createdAt: Date.now() - 15 * 60 * 1000,
    read: false,
    severity: 'warning',
    targetPage: 'Hospitals',
  },
  {
    id: 'NOTIF-04',
    type: 'inventory_updated',
    title: 'Hospital Inventory Updated',
    message: 'Karnataka Institute of Medical Sciences inventory synchronised after successful allocation dispatch.',
    timestamp: '25 mins ago',
    createdAt: Date.now() - 25 * 60 * 1000,
    read: true,
    severity: 'info',
    targetPage: 'Inventory',
  },
];

export const INITIAL_SETTINGS: Settings = {
  simulationDelayMs: 750, // 600 - 900 ms per step
  autoOpenProcessModal: true,
  enableSoundEffects: false,
  enableAutoAlerts: true,
};
