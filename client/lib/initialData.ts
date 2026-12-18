/**
 * MedAlloc Network Dataset — Mangaluru Emergency Resource Network
 *
 * Facility profiles, specialties, consultant panels, patient ratings and
 * emergency contact details are aligned with the published information of the
 * seven participating hospitals in Mangaluru, Karnataka.
 *
 * Capacity figures are the operational baseline maintained by hospital staff
 * inside the workspace and are reconciled whenever a resource is allocated.
 */

import {
  Hospital,
  InventoryItem,
  EmergencyRequest,
  AllocationHistoryItem,
  NotificationItem,
  Settings,
} from './types';
import { getDoctorsForHospital } from './doctors';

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
  rating: number;
  reviewCount: number;
  open24x7: boolean;
  description: string;
  specialties: string[];
  bloodAvailability: Record<string, number>;
  icuBeds: { total: number; occupied: number; available: number };
  equipment: { ventilators: number; oxygenCylinders: number };
  medicines: Array<{ name: string; stock: number; unit: string }>;
  ambulances: { total: number; available: number };
  doctorsAvailable: number;
}

/**
 * Emergency and health helpline numbers available across Mangaluru.
 */
const FACILITY_CONTACT = '24/7 emergency desk · 108';

/**
 * The seven-hospital Mangaluru network. Road distances are measured from the
 * city's central emergency catchment and are used for the nearest-facility
 * ranking shown to citizens.
 */
export const MANGALORE_FACILITIES: FacilitySeed[] = [
  {
    id: 1,
    name: 'Indiana Hospital & Heart Institute',
    shortName: 'Indiana Hospital',
    type: 'Private hospital',
    location: 'Pumpwell, Mangaluru',
    latitude: 12.8692,
    longitude: 74.8555,
    distanceKm: 20.8,
    status: 'Available',
    statusColor: 'emerald',
    rating: 4.8,
    reviewCount: 11500,
    open24x7: true,
    description:
      'Located at Pumpwell and known for cardiac care, with multi-specialty services available around the clock.',
    specialties: [
      'Interventional Cardiology',
      'Cardiac Sciences',
      'Pediatrics',
      'Pediatric Cardiology',
      'Critical Care',
      'Emergency Medicine',
    ],
    bloodAvailability: { 'A+': 34, 'A-': 12, 'B+': 28, 'B-': 10, 'AB+': 16, 'AB-': 5, 'O+': 38, 'O-': 14 },
    icuBeds: { total: 64, occupied: 52, available: 12 },
    equipment: { ventilators: 26, oxygenCylinders: 88 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 520, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 310, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 88, unit: 'cylinders' },
    ],
    ambulances: { total: 8, available: 5 },
    doctorsAvailable: 38,
  },
  {
    id: 2,
    name: 'KMC Hospital (Hampankatta & Attavar)',
    shortName: 'KMC Hospital',
    type: 'Private hospital',
    location: 'Hampankatta, Mangaluru',
    latitude: 12.8707,
    longitude: 74.8428,
    distanceKm: 19.7,
    status: 'Busy',
    statusColor: 'amber',
    rating: 4.7,
    reviewCount: 6900,
    open24x7: true,
    description:
      'A multi-specialty hospital with more than 40 departments, including cardiology, oncology, neurology and orthopedics.',
    specialties: [
      'Cardiology',
      'Neurology',
      'Neurosurgery',
      'Gastroenterology',
      'Oncology',
      'Orthopedics',
      'Obstetrics & Gynecology',
      'General Medicine',
    ],
    bloodAvailability: { 'A+': 30, 'A-': 10, 'B+': 26, 'B-': 9, 'AB+': 14, 'AB-': 4, 'O+': 34, 'O-': 12 },
    icuBeds: { total: 72, occupied: 61, available: 11 },
    equipment: { ventilators: 24, oxygenCylinders: 80 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 480, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 290, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 80, unit: 'cylinders' },
    ],
    ambulances: { total: 9, available: 6 },
    doctorsAvailable: 46,
  },
  {
    id: 3,
    name: 'A.J. Hospital & Research Centre',
    shortName: 'A.J. Hospital',
    type: 'General hospital',
    location: 'Kuntikana, Mangaluru',
    latitude: 12.8894,
    longitude: 74.856,
    distanceKm: 16.8,
    status: 'Available',
    statusColor: 'emerald',
    rating: 4.5,
    reviewCount: 6500,
    open24x7: true,
    description:
      'Located at Kuntikana, offering tertiary care across more than 30 medical disciplines.',
    specialties: [
      'Cardiac Surgery',
      'Urology',
      'Nephrology',
      'General Medicine',
      'Critical Care',
      'Emergency Medicine',
    ],
    bloodAvailability: { 'A+': 28, 'A-': 9, 'B+': 24, 'B-': 8, 'AB+': 13, 'AB-': 4, 'O+': 30, 'O-': 11 },
    icuBeds: { total: 56, occupied: 47, available: 9 },
    equipment: { ventilators: 20, oxygenCylinders: 72 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 440, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 260, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 72, unit: 'cylinders' },
    ],
    ambulances: { total: 7, available: 4 },
    doctorsAvailable: 32,
  },
  {
    id: 4,
    name: 'Father Muller Hospital',
    shortName: 'Father Muller',
    type: 'Private hospital',
    location: 'Kankanady, Mangaluru',
    latitude: 12.8656,
    longitude: 74.8437,
    distanceKm: 20.6,
    status: 'Low Stock',
    statusColor: 'rose',
    rating: 3.6,
    reviewCount: 1600,
    open24x7: true,
    description:
      'A long-standing multi-specialty and teaching hospital located at Kankanady.',
    specialties: [
      'General Medicine',
      'Urology',
      'Obstetrics & Gynecology',
      'General Surgery',
      'Pediatrics',
    ],
    bloodAvailability: { 'A+': 24, 'A-': 8, 'B+': 22, 'B-': 7, 'AB+': 12, 'AB-': 3, 'O+': 28, 'O-': 10 },
    icuBeds: { total: 48, occupied: 42, available: 6 },
    equipment: { ventilators: 16, oxygenCylinders: 64 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 380, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 220, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 64, unit: 'cylinders' },
    ],
    ambulances: { total: 6, available: 3 },
    doctorsAvailable: 28,
  },
  {
    id: 5,
    name: 'Yenepoya Speciality Hospital',
    shortName: 'Yenepoya Hospital',
    type: 'Private hospital',
    location: 'Kodailbail, Mangaluru',
    latitude: 12.8537,
    longitude: 74.8408,
    distanceKm: 19.3,
    status: 'Available',
    statusColor: 'emerald',
    rating: 4.1,
    reviewCount: 1100,
    open24x7: true,
    description:
      'Located at Kodailbail, providing multi-specialty care and visiting consultant services.',
    specialties: [
      'General Medicine',
      'Neurology',
      'Obstetrics & Gynecology',
      'Multi-Specialty Care',
    ],
    bloodAvailability: { 'A+': 20, 'A-': 7, 'B+': 18, 'B-': 6, 'AB+': 10, 'AB-': 3, 'O+': 24, 'O-': 8 },
    icuBeds: { total: 36, occupied: 30, available: 6 },
    equipment: { ventilators: 14, oxygenCylinders: 54 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 320, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 180, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 54, unit: 'cylinders' },
    ],
    ambulances: { total: 5, available: 3 },
    doctorsAvailable: 22,
  },
  {
    id: 6,
    name: 'Justice K.S. Hegde Charitable Hospital',
    shortName: 'K.S. Hegde Hospital',
    type: 'Hospital',
    location: 'Deralakatte, Mangaluru',
    latitude: 12.8157,
    longitude: 74.8835,
    distanceKm: 27.8,
    status: 'Busy',
    statusColor: 'amber',
    rating: 4.4,
    reviewCount: 1800,
    open24x7: true,
    description:
      'A large teaching and multi-specialty hospital serving the Deralakatte and Kotekar corridor.',
    specialties: [
      'Neurosurgery',
      'Medical Gastroenterology',
      'General Medicine',
      'Orthopedics',
      'Pediatrics',
    ],
    bloodAvailability: { 'A+': 26, 'A-': 8, 'B+': 22, 'B-': 7, 'AB+': 12, 'AB-': 4, 'O+': 30, 'O-': 10 },
    icuBeds: { total: 60, occupied: 49, available: 11 },
    equipment: { ventilators: 18, oxygenCylinders: 70 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 420, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 240, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 70, unit: 'cylinders' },
    ],
    ambulances: { total: 8, available: 5 },
    doctorsAvailable: 34,
  },
  {
    id: 7,
    name: 'Unity Hospital',
    shortName: 'Unity Hospital',
    type: 'Hospital',
    location: 'Kankanady, Mangaluru',
    latitude: 12.8665,
    longitude: 74.8442,
    distanceKm: 20.3,
    status: 'Available',
    statusColor: 'emerald',
    rating: 4.5,
    reviewCount: 1900,
    open24x7: true,
    description:
      'Located at Kankanady, offering multi-specialty, surgical and critical care services.',
    specialties: [
      'Nephrology',
      'General Medicine',
      'Critical Care',
      'General Surgery',
    ],
    bloodAvailability: { 'A+': 18, 'A-': 6, 'B+': 16, 'B-': 5, 'AB+': 9, 'AB-': 2, 'O+': 22, 'O-': 7 },
    icuBeds: { total: 32, occupied: 27, available: 5 },
    equipment: { ventilators: 12, oxygenCylinders: 48 },
    medicines: [
      { name: 'Paracetamol (500mg IV)', stock: 300, unit: 'vials' },
      { name: 'Ceftriaxone (1g)', stock: 170, unit: 'vials' },
      { name: 'Medical Oxygen 50L', stock: 48, unit: 'cylinders' },
    ],
    ambulances: { total: 5, available: 2 },
    doctorsAvailable: 20,
  },
];

function buildBloodComponents(
  bloodAvailability: Record<string, number>
): Record<string, Record<string, number>> {
  const result: Record<string, Record<string, number>> = {};
  Object.entries(bloodAvailability).forEach(([group, total]) => {
    const whole = Math.max(1, Math.round(total * 0.35));
    const prbc = Math.max(1, Math.round(total * 0.35));
    const platelets = Math.max(0, Math.round(total * 0.15));
    const plasma = Math.max(0, total - whole - prbc - platelets);
    result[group] = {
      'Whole Blood': whole,
      'Packed RBC': prbc,
      Platelets: platelets,
      Plasma: plasma,
    };
  });
  return result;
}

export const INITIAL_HOSPITALS: Hospital[] = MANGALORE_FACILITIES.map((facility) => ({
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
  rating: facility.rating,
  reviewCount: facility.reviewCount,
  open24x7: facility.open24x7,
  description: facility.description,
  specialties: facility.specialties,
  doctors: getDoctorsForHospital(facility.id),
  contact: FACILITY_CONTACT,
  bloodAvailability: facility.bloodAvailability,
  bloodComponents: buildBloodComponents(facility.bloodAvailability),
  hmsConnected: true,
  lastHmsSync: new Date().toISOString(),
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

export const INITIAL_INVENTORY: InventoryItem[] = MANGALORE_FACILITIES.flatMap(buildFacilityInventory);

/**
 * Active and recently completed requests across the Mangaluru network.
 */
export const INITIAL_REQUESTS: EmergencyRequest[] = [
  {
    id: 'REQ-101',
    patientName: 'Aarav Shetty',
    patientAge: 31,
    patientGender: 'M',
    patientLocation: 'Pumpwell, Mangaluru',
    originHospital: 'Indiana Hospital & Heart Institute',
    citizenId: 'cit-001',
    citizenName: 'Aarav Shetty',
    resourceType: 'Blood Products',
    resourceDetail: 'A+',
    resource: 'A+ Blood (2 Units)',
    quantity: 2,
    priority: 'Critical',
    status: 'Processing',
    timestamp: '8 mins ago',
    createdAt: Date.now() - 8 * 60 * 1000,
    emergencyReason: 'Acute chest pain with suspected myocardial infarction; cardiology team reviewing.',
  },
  {
    id: 'REQ-102',
    patientName: 'Priya Menon',
    patientAge: 34,
    patientGender: 'F',
    patientLocation: 'Kankanady, Mangaluru',
    originHospital: 'Father Muller Hospital',
    citizenId: 'cit-002',
    citizenName: 'Priya Menon',
    resourceType: 'ICU Bed',
    resourceDetail: 'Adult ICU Bed',
    resource: 'ICU Bed (1 Bed)',
    quantity: 1,
    priority: 'High',
    assignedHospital: 'KMC Hospital (Hampankatta & Attavar)',
    distanceKm: 1.1,
    estimatedArrivalTime: '6 mins',
    allocationId: 'ALC-4820',
    status: 'Allocated',
    timestamp: '16 mins ago',
    createdAt: Date.now() - 16 * 60 * 1000,
    emergencyReason: 'Severe pre-eclampsia requiring monitored critical care.',
  },
  {
    id: 'REQ-103',
    patientName: 'Rahul Verma',
    patientAge: 38,
    patientGender: 'M',
    patientLocation: 'Hampankatta, Mangaluru',
    originHospital: 'KMC Hospital (Hampankatta & Attavar)',
    citizenId: 'cit-003',
    citizenName: 'Rahul Verma',
    resourceType: 'Blood Products',
    resourceDetail: 'B-',
    resource: 'B- Blood (2 Units)',
    quantity: 2,
    priority: 'High',
    assignedHospital: 'KMC Hospital (Hampankatta & Attavar)',
    distanceKm: 0,
    estimatedArrivalTime: '4 mins',
    allocationId: 'ALC-4815',
    status: 'Completed',
    timestamp: '52 mins ago',
    createdAt: Date.now() - 52 * 60 * 1000,
    emergencyReason: 'Post-operative bleeding requiring transfusion support.',
  },
  {
    id: 'REQ-104',
    patientName: 'Ramesh Shetty',
    patientAge: 46,
    patientGender: 'M',
    patientLocation: 'Kuntikana, Mangaluru',
    originHospital: 'A.J. Hospital & Research Centre',
    resourceType: 'Blood Products',
    resourceDetail: 'A+',
    resource: 'A+ Blood (2 Units)',
    quantity: 2,
    priority: 'Critical',
    assignedHospital: 'Indiana Hospital & Heart Institute',
    distanceKm: 2.7,
    estimatedArrivalTime: '8 mins',
    allocationId: 'ALC-4819',
    status: 'Allocated',
    timestamp: '5 mins ago',
    createdAt: Date.now() - 5 * 60 * 1000,
    emergencyReason: 'Acute traumatic haemorrhage requiring emergent transfusion.',
  },
  {
    id: 'REQ-105',
    patientName: 'Sunitha Nair',
    patientAge: 58,
    patientGender: 'F',
    patientLocation: 'Kodailbail, Mangaluru',
    originHospital: 'Yenepoya Speciality Hospital',
    resourceType: 'Medical Oxygen',
    resourceDetail: '50L Cylinders',
    resource: 'Medical Oxygen (50L)',
    quantity: 1,
    priority: 'High',
    status: 'Processing',
    timestamp: '12 mins ago',
    createdAt: Date.now() - 12 * 60 * 1000,
    emergencyReason: 'Chronic pulmonary failure with falling oxygen saturation.',
  },
  {
    id: 'REQ-106',
    patientName: 'Imran Pasha',
    patientAge: 62,
    patientGender: 'M',
    patientLocation: 'Deralakatte, Mangaluru',
    originHospital: 'Justice K.S. Hegde Charitable Hospital',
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
    patientName: 'Lakshmi Devi',
    patientAge: 29,
    patientGender: 'F',
    patientLocation: 'Kankanady, Mangaluru',
    originHospital: 'Unity Hospital',
    resourceType: 'Pharmaceuticals',
    resourceDetail: 'Paracetamol (500mg IV)',
    resource: 'Paracetamol (500mg IV)',
    quantity: 4,
    priority: 'Medium',
    status: 'Pending',
    timestamp: 'Just now',
    createdAt: Date.now() - 1 * 60 * 1000,
    emergencyReason: 'Severe pyrexia management in the triage observation ward.',
  },
  {
    id: 'REQ-108',
    patientName: 'Venkatesh Gowda',
    patientAge: 67,
    patientGender: 'M',
    patientLocation: 'Attavar, Mangaluru',
    originHospital: 'KMC Hospital (Hampankatta & Attavar)',
    resourceType: 'Ventilator',
    resourceDetail: 'Mechanical Ventilator',
    resource: 'Ventilator (1 Unit)',
    quantity: 1,
    priority: 'Critical',
    assignedHospital: 'KMC Hospital (Hampankatta & Attavar)',
    distanceKm: 0,
    estimatedArrivalTime: '4 mins',
    allocationId: 'ALC-4808',
    status: 'Completed',
    timestamp: '1 hour ago',
    createdAt: Date.now() - 65 * 60 * 1000,
    emergencyReason: 'Acute respiratory distress syndrome requiring mechanical ventilation.',
  },
];

export const INITIAL_ALLOCATION_HISTORY: AllocationHistoryItem[] = [
  {
    id: 'ALC-4819',
    requestId: 'REQ-104',
    patient: 'Ramesh Shetty',
    hospital: 'Indiana Hospital & Heart Institute',
    resource: 'A+ Blood (2 Units)',
    quantity: 2,
    priority: 'Critical',
    distance: 2.7,
    estimatedArrivalTime: '8 mins',
    timestamp: '10:42 AM',
    createdAt: Date.now() - 5 * 60 * 1000,
    status: 'Allocated',
    reasonSelected: 'Nearest cardiac centre with a confirmed A+ reserve.',
  },
  {
    id: 'ALC-4820',
    requestId: 'REQ-102',
    patient: 'Priya Menon',
    hospital: 'KMC Hospital (Hampankatta & Attavar)',
    resource: 'ICU Bed (1 Bed)',
    quantity: 1,
    priority: 'High',
    distance: 1.1,
    estimatedArrivalTime: '6 mins',
    timestamp: '10:31 AM',
    createdAt: Date.now() - 16 * 60 * 1000,
    status: 'Allocated',
    reasonSelected: 'Nearest tertiary facility with an available critical-care bed.',
  },
  {
    id: 'ALC-4815',
    requestId: 'REQ-103',
    patient: 'Rahul Verma',
    hospital: 'KMC Hospital (Hampankatta & Attavar)',
    resource: 'B- Blood (2 Units)',
    quantity: 2,
    priority: 'High',
    distance: 0,
    estimatedArrivalTime: '4 mins',
    timestamp: '09:55 AM',
    createdAt: Date.now() - 52 * 60 * 1000,
    status: 'Completed',
    reasonSelected: 'On-site blood bank matched the requested group and quantity.',
  },
  {
    id: 'ALC-4808',
    requestId: 'REQ-108',
    patient: 'Venkatesh Gowda',
    hospital: 'KMC Hospital (Hampankatta & Attavar)',
    resource: 'Ventilator (1 Unit)',
    quantity: 1,
    priority: 'Critical',
    distance: 0,
    estimatedArrivalTime: '4 mins',
    timestamp: '09:20 AM',
    createdAt: Date.now() - 65 * 60 * 1000,
    status: 'Completed',
    reasonSelected: 'Immediate ventilator reserve released by the critical-care team.',
  },
  {
    id: 'ALC-4805',
    requestId: 'REQ-099',
    patient: 'Harish Bhat',
    hospital: 'Unity Hospital',
    resource: 'ICU Bed (1 Bed)',
    quantity: 1,
    priority: 'Critical',
    distance: 1.8,
    estimatedArrivalTime: '7 mins',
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
    title: 'Low O- Blood Reserve',
    message: 'Unity Hospital: O- reserve is down to 7 units. Confirm replenishment with the blood bank.',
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
    message:
      'Ramesh Shetty matched to Indiana Hospital & Heart Institute for 2 units of A+ Blood.',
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
    message:
      'Father Muller Hospital has 6 ICU beds available. Consider diverting non-critical admissions.',
    timestamp: '15 mins ago',
    createdAt: Date.now() - 15 * 60 * 1000,
    read: false,
    severity: 'warning',
    targetPage: 'Hospitals',
  },
  {
    id: 'NOTIF-04',
    type: 'inventory_updated',
    title: 'Inventory Synchronised',
    message:
      'KMC Hospital inventory updated after the B- blood allocation for Rahul Verma.',
    timestamp: '25 mins ago',
    createdAt: Date.now() - 25 * 60 * 1000,
    read: true,
    severity: 'info',
    targetPage: 'Inventory',
  },
];

export const INITIAL_SETTINGS: Settings = {
  simulationDelayMs: 750,
  autoOpenProcessModal: true,
  enableSoundEffects: false,
  enableAutoAlerts: true,
  alpha: 1.0,
  beta: 10.0,
  allowCompatibleBlood: true,
  hmsAutoSync: true,
};
