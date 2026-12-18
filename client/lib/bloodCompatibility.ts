/**
 * ABO/Rh Blood Group & Component Compatibility Matrix
 */

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const BLOOD_COMPONENTS = ['Whole Blood', 'Packed RBC', 'Platelets', 'Plasma'] as const;
export type BloodComponent = (typeof BLOOD_COMPONENTS)[number];

/**
 * Compatible donor groups ordered by clinical preference (exact match first).
 * RBC / Whole Blood uses red-cell compatibility (O- universal donor).
 * Plasma uses reverse compatibility (AB+/AB- universal plasma donor).
 */
const RBC_DONORS: Record<string, string[]> = {
  'AB+': ['AB+', 'A+', 'B+', 'O+', 'AB-', 'A-', 'B-', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-'],
};

const PLASMA_DONORS: Record<string, string[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'],
  'A-': ['A-', 'AB-', 'A+', 'AB+'],
  'A+': ['A+', 'AB+', 'A-', 'AB-'],
  'B-': ['B-', 'AB-', 'B+', 'AB+'],
  'B+': ['B+', 'AB+', 'B-', 'AB-'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

export function getCompatibleDonors(
  requestedGroup: string,
  component: string = 'Whole Blood'
): string[] {
  const normalized = requestedGroup.trim().toUpperCase();
  if (component === 'Plasma') {
    return PLASMA_DONORS[normalized] || [normalized];
  }
  return RBC_DONORS[normalized] || [normalized];
}

export function isDonorCompatible(
  donorGroup: string,
  recipientGroup: string,
  component: string = 'Whole Blood'
): boolean {
  return getCompatibleDonors(recipientGroup, component).includes(donorGroup.trim().toUpperCase());
}
