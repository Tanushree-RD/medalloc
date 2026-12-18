/**
 * Local authentication layer for MedAlloc.
 *
 * Accounts are provisioned for the citizen and hospital portals, and the active
 * session is persisted to browser storage so a refresh keeps the user signed in.
 */

export type UserRole = 'citizen' | 'hospital' | 'blood_bank' | 'admin';

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  city: string;
  bloodGroup?: string;
  avatarInitials: string;
  title?: string;
  hospitalId?: number;
  hospitalName?: string;
}

export interface PortalAccount extends AuthUser {
  password: string;
}

export const AUTH_STORAGE_KEY = 'medalloc_auth_session_v2';

export const ACCESS_KEYS: Record<UserRole, string> = {
  citizen: 'citizen2026',
  hospital: 'hospital2026',
  blood_bank: 'bloodbank2026',
  admin: 'admin2026',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  citizen: 'Citizen / Patient',
  hospital: 'Hospital Staff',
  blood_bank: 'Blood Bank',
  admin: 'Network Admin',
};

export const PORTAL_ACCOUNTS: PortalAccount[] = [
  {
    id: 'cit-001',
    role: 'citizen',
    name: 'Aarav Shetty',
    email: 'aarav.shetty@gmail.com',
    password: ACCESS_KEYS.citizen,
    phone: '+91 98450 11223',
    city: 'Pumpwell, Mangaluru',
    bloodGroup: 'B+',
    avatarInitials: 'AS',
    title: 'Citizen / Patient',
  },
  {
    id: 'cit-002',
    role: 'citizen',
    name: 'Priya Menon',
    email: 'priya.menon@gmail.com',
    password: ACCESS_KEYS.citizen,
    phone: '+91 98860 44556',
    city: 'Kankanady, Mangaluru',
    bloodGroup: 'O+',
    avatarInitials: 'PM',
    title: 'Citizen / Patient',
  },
  {
    id: 'cit-003',
    role: 'citizen',
    name: 'Rahul Verma',
    email: 'rahul.verma@outlook.com',
    password: ACCESS_KEYS.citizen,
    phone: '+91 99000 77889',
    city: 'Hampankatta, Mangaluru',
    bloodGroup: 'A-',
    avatarInitials: 'RV',
    title: 'Citizen / Patient',
  },
  {
    id: 'staff-001',
    role: 'hospital',
    name: 'Dr. Ananya Rao',
    email: 'ananya.rao@medalloc.health',
    password: ACCESS_KEYS.hospital,
    phone: '+91 824 222 5511',
    city: 'Mangaluru',
    bloodGroup: 'O+',
    avatarInitials: 'AR',
    title: 'Emergency Dispatch Lead',
    hospitalId: 1,
    hospitalName: 'Indiana Hospital & Heart Institute',
  },
  {
    id: 'staff-002',
    role: 'hospital',
    name: 'Dr. Vikram Shetty',
    email: 'vikram.shetty@medalloc.health',
    password: ACCESS_KEYS.hospital,
    phone: '+91 824 244 9900',
    city: 'Mangaluru',
    bloodGroup: 'A+',
    avatarInitials: 'VS',
    title: 'Triage Coordinator',
    hospitalId: 2,
    hospitalName: 'KMC Hospital (Hampankatta & Attavar)',
  },
  {
    id: 'bb-001',
    role: 'blood_bank',
    name: 'Dr. Kavya Hegde',
    email: 'bloodbank@medalloc.health',
    password: ACCESS_KEYS.blood_bank,
    phone: '+91 824 242 3344',
    city: 'Hampankatta, Mangaluru',
    bloodGroup: 'O-',
    avatarInitials: 'KH',
    title: 'Blood Bank Officer',
    hospitalId: 1,
    hospitalName: 'Mangaluru Central Blood Bank Network',
  },
  {
    id: 'adm-001',
    role: 'admin',
    name: 'Arjun Kulkarni',
    email: 'admin@medalloc.health',
    password: ACCESS_KEYS.admin,
    phone: '+91 824 222 1000',
    city: 'Mangaluru',
    bloodGroup: 'B+',
    avatarInitials: 'AK',
    title: 'Regional Health Command Admin',
  },
];

export function getInitials(name: string): string {
  const parts = name
    .replace(/^Dr\.?\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return 'MA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getAccountsForRole(role: UserRole): PortalAccount[] {
  return PORTAL_ACCOUNTS.filter((account) => account.role === role);
}

function stripSecret(account: PortalAccount): AuthUser {
  const user: Partial<PortalAccount> = { ...account };
  delete user.password;
  return user as AuthUser;
}

export function authenticate(
  email: string,
  password: string,
  role: UserRole
): { user?: AuthUser; error?: string } {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return { error: 'Enter the email address linked to your account.' };
  if (!password) return { error: 'Enter your access key to continue.' };

  const account = PORTAL_ACCOUNTS.find(
    (candidate) => candidate.email.toLowerCase() === normalizedEmail
  );

  if (!account) {
    return { error: 'No account matches that email address.' };
  }

  if (account.role !== role) {
    return {
      error: `This account belongs to the ${ROLE_LABELS[account.role]} portal. Switch the selected role and try again.`,
    };
  }

  if (account.password !== password) {
    return { error: 'Incorrect access key. Use the key issued for this portal.' };
  }

  return { user: stripSecret(account) };
}

export function authenticateById(accountId: string): AuthUser | null {
  const account = PORTAL_ACCOUNTS.find((candidate) => candidate.id === accountId);
  return account ? stripSecret(account) : null;
}

export function getStoredSession(): AuthUser | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed?.id || !['citizen', 'hospital', 'blood_bank', 'admin'].includes(parsed.role)) {
      return null;
    }
    return parsed;
  } catch (error) {
    console.warn('Unable to read MedAlloc auth session:', error);
    return null;
  }
}

export function saveSession(user: AuthUser): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } catch (error) {
    console.error('Unable to persist MedAlloc auth session:', error);
  }
}

export function clearStoredSession(): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}
