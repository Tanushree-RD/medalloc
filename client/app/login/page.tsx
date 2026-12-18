'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import {
  PortalAccount,
  ROLE_LABELS,
  UserRole,
  getAccountsForRole,
  getInitials,
} from '@/lib/auth';
import { HospitalRegistrationForm } from '@/components/hospitals/HospitalRegistrationForm';
import { registerHospitalApi } from '@/lib/api';
import { Hospital, RegisterHospitalInput } from '@/lib/types';
import { storage } from '@/lib/storage';

const ROLE_CARDS: Array<{
  role: UserRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: 'citizen',
    title: 'Citizen / Patient',
    description: 'Submit requests & track assigned hospital.',
    icon: UserRound,
  },
  {
    role: 'hospital',
    title: 'Hospital Staff / Admin',
    description: 'Register hospital, blood bank & manage transfers.',
    icon: Stethoscope,
  },
];

const MINI_FLOW = [
  { label: 'Hospital Connected', done: true },
  { label: 'Emergency Submitted', done: true },
  { label: 'Hospital Assigned', done: true, active: true },
  { label: 'Handover Complete', done: false },
];

export default function LoginPage() {
  const { user, isHydrated, login, loginWithUser } = useAuth();
  const router = useRouter();

  const [role, setRole] = useState<UserRole>('citizen');
  const [hospitalMode, setHospitalMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const accounts = getAccountsForRole(role);

  useEffect(() => {
    if (isHydrated && user) {
      router.replace('/app');
    }
  }, [isHydrated, user, router]);

  // Respect the role / registration mode chosen on the landing page.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const requestedRole = params.get('role');
    const mode = params.get('mode');
    if (requestedRole === 'citizen') {
      setRole('citizen');
    } else if (requestedRole === 'hospital' || requestedRole === 'blood_bank' || requestedRole === 'admin') {
      setRole('hospital');
      if (mode === 'register') setHospitalMode('register');
    }
  }, []);

  // Pre-fill the first authorized identity whenever the role changes.
  useEffect(() => {
    const firstAccount = getAccountsForRole(role)[0];
    if (firstAccount) {
      setSelectedAccountId(firstAccount.id);
      setEmail(firstAccount.email);
      setPassword(firstAccount.password);
      setError(null);
    }
    if (role === 'citizen') {
      setHospitalMode('signin');
    }
  }, [role]);

  if (!isHydrated || user) {
    return (
      <div className="min-h-screen bg-[#fafafc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 rounded-full border-2 border-slate-900 border-t-transparent animate-spin" />
          <span className="text-xs font-medium text-slate-400">Restoring session...</span>
        </div>
      </div>
    );
  }

  const handleSelectAccount = (account: PortalAccount) => {
    setSelectedAccountId(account.id);
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const result = login(email, password, role);
    if (!result.success) {
      setError(result.error || 'Unable to sign in with those credentials.');
      setIsSubmitting(false);
      return;
    }

    router.push('/app');
  };

  const handleRegisterAndConnect = async (
    input: RegisterHospitalInput,
    staffMeta?: { staffName: string; staffEmail: string }
  ): Promise<Hospital> => {
    let created: Hospital | null = null;
    try {
      const res = await registerHospitalApi(input);
      if (res?.data) {
        created = res.data;
      }
    } catch {
      // Fallback to local storage if backend is offline
    }

    const existing = storage.getHospitals();
    if (!created) {
      const nextId = existing.reduce((max, h) => Math.max(max, h.id), 0) + 1;
      created = {
        id: nextId,
        name: input.name,
        shortName: input.name.split(' ').slice(0, 2).join(' '),
        type: 'Connected Hospital',
        location: input.location,
        latitude: input.latitude || 12.8745,
        longitude: input.longitude || 74.8525,
        distanceKm: 5,
        status: input.icuAvailable >= 6 ? 'Available' : 'Busy',
        rating: 4.5,
        reviewCount: 1,
        open24x7: true,
        hmsConnected: true,
        lastHmsSync: new Date().toISOString(),
        bloodAvailability: input.bloodAvailability,
        icuBeds: {
          total: input.icuTotal,
          occupied: Math.max(0, input.icuTotal - input.icuAvailable),
          available: input.icuAvailable,
        },
        medicines: [
          { name: 'Paracetamol (500mg IV)', stock: input.paracetamolStock ?? 240, unit: 'vials' },
          { name: 'Medical Oxygen 50L', stock: input.oxygenCylinders ?? 40, unit: 'cylinders' },
        ],
        ambulances: {
          total: input.ambulancesTotal ?? 4,
          available: input.ambulancesAvailable ?? 3,
        },
        doctorsAvailable: 16,
        contact: input.contact || '24/7 emergency desk · 108',
      };
      storage.saveHospitals([...existing, created]);
    } else if (!existing.some((h) => h.id === created!.id)) {
      storage.saveHospitals([...existing, created]);
    }

    const staffName = staffMeta?.staffName || `${created.shortName || created.name} Desk`;
    loginWithUser({
      id: `hosp-reg-${created.id}`,
      role: 'hospital',
      name: staffName,
      email: staffMeta?.staffEmail || `desk@hospital${created.id}.medalloc.health`,
      phone: input.contact || '+91 824 240 1080',
      city: created.location,
      avatarInitials: getInitials(staffName),
      title: 'Hospital Staff / Admin',
      hospitalId: created.id,
      hospitalName: created.name,
    });

    router.push('/app');
    return created;
  };

  return (
    <div className="min-h-screen ppt-mesh text-stone-900 font-sans antialiased">
      <div className="min-h-screen grid lg:grid-cols-[0.95fr_1.05fr]">
        {/* Brand / context panel */}
        <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-stone-900/20 bg-[#fcf9f5]/45 backdrop-blur-md text-stone-900 p-12 xl:p-16">
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full border border-stone-900/15" />

          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/medalloc-logo.png"
                alt="MedAlloc logo"
                width={48}
                height={44}
                className="h-11 w-auto rounded-xl bg-white p-1 border border-stone-900/25 shadow-xs object-contain"
              />
              <div>
                <span className="font-serif font-semibold text-base tracking-tight block leading-tight text-stone-950">
                  MedAlloc
                </span>
                <span className="text-[10px] uppercase tracking-[0.16em] text-stone-500 block mt-0.5">
                  Emergency Resource Network
                </span>
              </div>
            </Link>
          </div>

          <div className="relative space-y-8 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#fcf9f5]/90 border border-stone-900/70 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-800">
              <span className="h-2 w-2 rounded-full bg-emerald-600 animate-breathing-dot" />
              Mangaluru emergency network
            </div>

            <div className="space-y-4">
              <h1 className="font-serif text-4xl xl:text-[3.1rem] leading-[1.08] font-medium tracking-[-0.025em] text-stone-950">
                Connect your hospital. Coordinate every emergency.
              </h1>
              <p className="text-sm xl:text-base text-stone-600 leading-relaxed">
                Two simple portals for Citizens and Hospital Staff / Admin — register hospital beds &amp; blood banks, handle citizen emergencies, and allocate supplies between partner hospitals.
              </p>
            </div>

            <div className="rounded-3xl border border-stone-900/75 bg-[#fcf9f5]/90 p-5 space-y-4 shadow-editorial">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-600">
                  Network workflow
                </span>
                <span className="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#b7cbe3]/75 border border-stone-900/30 text-stone-900">
                  LIVE
                </span>
              </div>

              <div className="space-y-3">
                {MINI_FLOW.map((step, index) => (
                  <div key={step.label} className="flex items-center gap-3">
                    <div className="relative flex flex-col items-center">
                      <div
                        className={`h-5 w-5 rounded-full flex items-center justify-center border ${
                          step.done
                            ? 'bg-[#bed4a8] border-stone-900 text-stone-950'
                            : 'border-stone-900/25 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </div>
                      {index < MINI_FLOW.length - 1 && (
                        <div
                          className={`w-px h-5 ${step.done ? 'bg-stone-900/40' : 'bg-stone-900/15'}`}
                        />
                      )}
                    </div>
                    <span
                      className={`text-xs ${
                        step.active
                          ? 'text-stone-950 font-semibold'
                          : step.done
                          ? 'text-stone-700'
                          : 'text-stone-400'
                      }`}
                    >
                      {step.label}
                    </span>
                    {step.active && (
                      <span className="ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#efc19c]/80 border border-stone-900/25 text-stone-950">
                        Live
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="relative text-[11px] text-stone-600">
            Mangaluru, Karnataka · 24/7 dispatch
          </div>
        </aside>

        {/* Login / Registration panel */}
        <main className="flex flex-col min-h-screen">
          <div className="p-6 sm:p-8 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-slate-950 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>

            <div className="lg:hidden flex items-center gap-2">
              <Image
                src="/medalloc-logo.png"
                alt="MedAlloc logo"
                width={36}
                height={32}
                className="h-8 w-auto rounded-lg bg-white p-0.5 border border-black/[0.06] object-contain"
              />
              <span className="text-sm font-semibold tracking-tight">MedAlloc</span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Authorized access
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center px-6 pb-10">
            <div className="w-full max-w-lg space-y-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                  <HeartPulse className="h-3.5 w-3.5" />
                  MedAlloc Portal
                </div>
                <h1 className="text-3xl sm:text-[2.15rem] font-semibold tracking-[-0.035em] text-slate-950">
                  {role === 'hospital' && hospitalMode === 'register'
                    ? 'Register & Connect Hospital'
                    : 'Sign in'}
                </h1>
                <p className="text-sm text-slate-500 leading-relaxed">
                  {role === 'hospital' && hospitalMode === 'register'
                    ? 'Enter your hospital beds and blood bank stock to connect immediately.'
                    : 'Choose Citizen or Hospital Staff / Admin to continue.'}
                </p>
              </div>

              {/* 2 Role Cards */}
              <div className="grid grid-cols-2 gap-3">
                {ROLE_CARDS.map((card) => {
                  const Icon = card.icon;
                  const selected = role === card.role;

                  return (
                    <button
                      key={card.role}
                      type="button"
                      onClick={() => setRole(card.role)}
                      aria-pressed={selected}
                      className={`relative text-left rounded-2xl border p-4 transition-all duration-150 cursor-pointer ${
                        selected
                          ? 'border-slate-950 bg-white shadow-editorial ring-1 ring-slate-950'
                          : 'border-black/[0.07] bg-white/60 hover:bg-white hover:border-black/[0.12]'
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-3 right-3 h-5 w-5 rounded-full bg-slate-950 text-white flex items-center justify-center">
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center mb-3 ${
                          selected
                            ? card.role === 'citizen'
                              ? 'bg-[#b7cbe3] border border-stone-900/40 text-stone-950'
                              : 'bg-[#edb9c4] border border-stone-900/40 text-stone-950'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        <Icon className="h-4 w-4 stroke-[1.75]" />
                      </div>
                      <span className="text-sm font-semibold text-slate-950 block">
                        {card.title}
                      </span>
                      <span className="text-[11px] text-slate-500 leading-snug block mt-1">
                        {card.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Hospital Sign In vs Register New Hospital Switcher */}
              {role === 'hospital' && (
                <div className="inline-flex p-1 bg-[#fcf9f5]/90 border border-stone-900/15 rounded-full">
                  <button
                    type="button"
                    onClick={() => setHospitalMode('signin')}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      hospitalMode === 'signin'
                        ? 'bg-stone-900 text-[#fcf9f5]'
                        : 'text-stone-600 hover:text-stone-950'
                    }`}
                  >
                    Sign in (Existing Hospital)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHospitalMode('register')}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      hospitalMode === 'register'
                        ? 'bg-stone-900 text-[#fcf9f5]'
                        : 'text-stone-600 hover:text-stone-950'
                    }`}
                  >
                    <Building2 className="h-3 w-3" />
                    Register New Hospital
                  </button>
                </div>
              )}

              {role === 'hospital' && hospitalMode === 'register' ? (
                <div className="rounded-3xl bg-[#fcf9f5]/90 border border-stone-900/20 p-5 sm:p-6 shadow-editorial">
                  <HospitalRegistrationForm
                    includeStaffAccount
                    onRegister={handleRegisterAndConnect}
                    submitLabel="Register, Connect & Open Portal"
                  />
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                        Quick demo accounts
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {accounts.length} available
                      </span>
                    </div>

                    <div className="space-y-2">
                      {accounts.map((account) => {
                        const selected = selectedAccountId === account.id;

                        return (
                          <button
                            key={account.id}
                            type="button"
                            onClick={() => handleSelectAccount(account)}
                            className={`w-full text-left rounded-xl border px-3.5 py-3 transition-all duration-150 flex items-center gap-3 cursor-pointer ${
                              selected
                                ? 'border-slate-950 bg-white shadow-editorial-sm'
                                : 'border-black/[0.06] bg-white/60 hover:bg-white hover:border-black/[0.12]'
                            }`}
                          >
                            <div
                              className={`h-9 w-9 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                                selected
                                  ? 'bg-slate-950 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {account.avatarInitials}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-slate-950 truncate">
                                  {account.name}
                                </span>
                                {selected && (
                                  <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                                    Selected
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {account.role === 'hospital'
                                  ? account.hospitalName || account.title
                                  : account.city}
                              </p>
                            </div>
                            {selected ? (
                              <CheckCircle2 className="h-4 w-4 text-slate-950 shrink-0" />
                            ) : (
                              <span className="h-4 w-4 rounded-full border border-slate-200 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Credentials */}
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label htmlFor="email" className="text-[11px] font-medium text-slate-600">
                        Email address
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                        <input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(event) => {
                            setEmail(event.target.value);
                            setSelectedAccountId(null);
                          }}
                          autoComplete="email"
                          className="w-full h-11 pl-9 pr-3 rounded-xl bg-white border border-black/[0.08] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-950/10 focus:border-slate-950 transition"
                          placeholder="you@example.com"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="password" className="text-[11px] font-medium text-slate-600">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                        <input
                          id="password"
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(event) => {
                            setPassword(event.target.value);
                            setSelectedAccountId(null);
                          }}
                          autoComplete="current-password"
                          className="w-full h-11 pl-9 pr-10 rounded-xl bg-white border border-black/[0.08] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-950/10 focus:border-slate-950 transition"
                          placeholder="Enter access key"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((previous) => !previous)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 leading-relaxed">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-12 rounded-full bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-[#fcf9f5] text-sm font-semibold border border-stone-900 transition-all active:scale-[0.99] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        Sign in to {ROLE_LABELS[role]}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
