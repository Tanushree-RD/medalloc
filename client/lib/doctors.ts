/**
 * Consultant roster for the Mangaluru hospital network.
 *
 * The directory is grouped by specialty so citizens can identify the right
 * specialist before raising an emergency request, while hospital cards only
 * show the consultants attached to that facility.
 */

import { Doctor } from './types';

export const MANGALORE_DOCTORS: Doctor[] = [
  // Cardiology & Cardiac Surgery
  {
    id: 'DOC-01',
    name: 'Dr. Yusuf Kumble',
    specialty: 'Interventional Cardiologist',
    group: 'Cardiology & Cardiac Surgery',
    hospitalId: 1,
    hospitalName: 'Indiana Hospital & Heart Institute',
  },
  {
    id: 'DOC-02',
    name: 'Dr. Jayashankar Marla',
    specialty: 'Cardiac Surgeon',
    group: 'Cardiology & Cardiac Surgery',
    hospitalId: 3,
    hospitalName: 'A.J. Hospital & Research Centre',
  },
  {
    id: 'DOC-03',
    name: 'Dr. Manjunath B.V.',
    specialty: 'Interventional Cardiologist',
    group: 'Cardiology & Cardiac Surgery',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-04',
    name: 'Dr. Sambhram Shetty H.S.',
    specialty: 'Cardiologist',
    group: 'Cardiology & Cardiac Surgery',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-05',
    name: 'Dr. Harish Raghavan',
    specialty: 'Cardiologist',
    group: 'Cardiology & Cardiac Surgery',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },

  // General Medicine
  {
    id: 'DOC-06',
    name: 'Dr. Manjunath B.V.',
    specialty: 'General Physician',
    group: 'General Medicine',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-07',
    name: 'Dr. Sunil Shetty K.R.',
    specialty: 'General Physician',
    group: 'General Medicine',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-08',
    name: 'Dr. Latha Sharma',
    specialty: 'General Physician',
    group: 'General Medicine',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-09',
    name: 'Dr. Mansoor',
    specialty: 'General Physician',
    group: 'General Medicine',
    hospitalId: 7,
    hospitalName: 'Unity Hospital',
  },
  {
    id: 'DOC-10',
    name: 'Dr. Archith Boloor',
    specialty: 'General Physician',
    group: 'General Medicine',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },

  // Neurology & Neurosurgery
  {
    id: 'DOC-11',
    name: 'Dr. Saurabh Rai',
    specialty: 'Neurologist',
    group: 'Neurology & Neurosurgery',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-12',
    name: 'Dr. Sunil Shetty K.R.',
    specialty: 'Neurosurgeon',
    group: 'Neurology & Neurosurgery',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-13',
    name: 'Dr. Arjun Shetty',
    specialty: 'Neurosurgeon',
    group: 'Neurology & Neurosurgery',
    hospitalId: 6,
    hospitalName: 'Justice K.S. Hegde Charitable Hospital',
  },
  {
    id: 'DOC-14',
    name: 'Dr. Arpita Shrivastava',
    specialty: 'Neurologist',
    group: 'Neurology & Neurosurgery',
    hospitalId: 5,
    hospitalName: 'Yenepoya Speciality Hospital',
  },

  // Gastroenterology
  {
    id: 'DOC-15',
    name: 'Dr. Ashwin Alva',
    specialty: 'Surgical Gastroenterologist',
    group: 'Gastroenterology',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-16',
    name: 'Dr. Shivaprasad B.',
    specialty: 'Medical Gastroenterologist',
    group: 'Gastroenterology',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'DOC-17',
    name: 'Dr. Anurag Shetty',
    specialty: 'Medical Gastroenterologist',
    group: 'Gastroenterology',
    hospitalId: 6,
    hospitalName: 'Justice K.S. Hegde Charitable Hospital',
  },

  // Urology & Nephrology
  {
    id: 'DOC-18',
    name: 'Dr. Prashanth Marla K.',
    specialty: 'Urologist',
    group: 'Urology & Nephrology',
    hospitalId: 3,
    hospitalName: 'A.J. Hospital & Research Centre',
  },
  {
    id: 'DOC-19',
    name: 'Dr. Roshan V. Shetty',
    specialty: 'Urologist',
    group: 'Urology & Nephrology',
    hospitalId: 4,
    hospitalName: 'Father Muller Hospital',
  },
  {
    id: 'DOC-20',
    name: 'Dr. Ashok Bhat',
    specialty: 'Nephrologist',
    group: 'Urology & Nephrology',
    hospitalId: 7,
    hospitalName: 'Unity Hospital',
  },

  // Pediatrics
  {
    id: 'DOC-21',
    name: 'Prof. Dr. Ali Kumble',
    specialty: 'Pediatrician',
    group: 'Pediatrics',
    hospitalId: 1,
    hospitalName: 'Indiana Hospital & Heart Institute',
  },
  {
    id: 'DOC-22',
    name: 'Dr. Prem Alva K.B.',
    specialty: 'Pediatric Cardiologist',
    group: 'Pediatrics',
    hospitalId: 1,
    hospitalName: 'Indiana Hospital & Heart Institute',
  },

  // Obstetrics & Gynecology
  {
    id: 'DOC-23',
    name: 'Dr. Arthika Shetty',
    specialty: 'Obstetrician & Gynecologist',
    group: 'Obstetrics & Gynecology',
    hospitalId: 5,
    hospitalName: 'Yenepoya Speciality Hospital',
  },
  {
    id: 'DOC-24',
    name: 'Dr. Samskruthi H.S. Shetty',
    specialty: 'Obstetrician & Gynecologist',
    group: 'Obstetrics & Gynecology',
    hospitalId: 4,
    hospitalName: 'Father Muller Hospital',
  },
  {
    id: 'DOC-25',
    name: 'Dr. Latha Sharma',
    specialty: 'Obstetrician & Gynecologist',
    group: 'Obstetrics & Gynecology',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
];

export const SPECIALTY_GROUPS = [
  'Cardiology & Cardiac Surgery',
  'General Medicine',
  'Neurology & Neurosurgery',
  'Gastroenterology',
  'Urology & Nephrology',
  'Pediatrics',
  'Obstetrics & Gynecology',
];

export const DOCTOR_DIRECTORY = SPECIALTY_GROUPS.map((group) => ({
  group,
  doctors: MANGALORE_DOCTORS.filter((doctor) => doctor.group === group),
}));

/**
 * Returns one entry per consultant for a facility. A consultant can appear in
 * more than one specialty group, so the hospital view de-duplicates by name.
 */
export function getDoctorsForHospital(hospitalId: number): Doctor[] {
  const seen = new Set<string>();

  return MANGALORE_DOCTORS.filter((doctor) => {
    if (doctor.hospitalId !== hospitalId || seen.has(doctor.name)) return false;
    seen.add(doctor.name);
    return true;
  });
}
