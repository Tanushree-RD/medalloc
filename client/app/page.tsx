'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Droplet,
  MapPin,
  Phone,
  Siren,
  Star,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { INITIAL_HOSPITALS } from '@/lib/initialData';
import { LiveResourceSearch } from '@/components/landing/LiveResourceSearch';

const QUEUE_PREVIEW = [
  {
    patient: 'Ramesh Shetty',
    resource: 'A+ Blood · 2 units',
    status: 'Assigned',
    statusClass: 'bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-500',
    priority: 'Critical',
    priorityClass: 'bg-rose-50 text-rose-700',
  },
  {
    patient: 'Sunitha Nair',
    resource: 'Medical Oxygen · 50L',
    status: 'Processing',
    statusClass: 'bg-amber-50 text-amber-700',
    dotClass: 'bg-amber-500',
    priority: 'High',
    priorityClass: 'bg-amber-50 text-amber-700',
  },
  {
    patient: 'Imran Pasha',
    resource: 'ICU Bed · 1 bed',
    status: 'Submitted',
    statusClass: 'bg-slate-100 text-slate-600',
    dotClass: 'bg-slate-400',
    priority: 'High',
    priorityClass: 'bg-amber-50 text-amber-700',
  },
];

const NETWORK_ICU = INITIAL_HOSPITALS.reduce(
  (total, hospital) => total + hospital.icuBeds.available,
  0
);

const NETWORK_BLOOD = INITIAL_HOSPITALS.reduce(
  (total, hospital) =>
    total + Object.values(hospital.bloodAvailability).reduce((sum, units) => sum + units, 0),
  0
);

const NETWORK_SPECIALISTS = INITIAL_HOSPITALS.reduce(
  (total, hospital) => total + (hospital.doctors?.length ?? 0),
  0
);

const AVERAGE_RATING = (
  INITIAL_HOSPITALS.reduce((total, hospital) => total + (hospital.rating ?? 0), 0) /
  INITIAL_HOSPITALS.length
).toFixed(1);

const WORKFLOW = [
  {
    step: '01',
    title: 'Submit',
    description: 'A citizen raises an emergency request with resource, priority, and location details.',
  },
  {
    step: '02',
    title: 'Processing',
    description: 'Hospital staff review the request and verify available reserves in the network.',
  },
  {
    step: '03',
    title: 'Hospital Assigned',
    description: 'The closest facility with confirmed stock is locked in and the citizen is notified.',
  },
  {
    step: '04',
    title: 'Completed',
    description: 'Resources are handed over, inventory is reconciled, and the case is archived.',
  },
];

const NETWORK_STATS = [
  { value: '7', label: 'Mangaluru hospital hubs', icon: Building2 },
  { value: '24/7', label: 'Emergency & trauma desks', icon: Clock },
  { value: AVERAGE_RATING, label: 'Average patient rating', icon: Star },
  { value: String(NETWORK_SPECIALISTS), label: 'Named specialists', icon: Stethoscope },
];

export default function LandingPage() {
  const { user, isHydrated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isHydrated && user) {
      router.replace('/app');
    }
  }, [isHydrated, user, router]);

  if (!isHydrated || user) {
    return (
      <div className="min-h-screen bg-[#fafafc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 rounded-full border-2 border-slate-900 border-t-transparent animate-spin" />
          <span className="text-xs font-medium text-slate-400">Preparing MedAlloc...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafc] text-slate-950 font-sans antialiased selection:bg-slate-950 selection:text-white">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-black/[0.04] bg-[#fafafc]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-18 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image
              src="/medalloc-logo.png"
              alt="MedAlloc logo"
              width={44}
              height={40}
              className="h-10 w-auto rounded-xl bg-white p-1 border border-black/[0.06] shadow-xs object-contain"
            />
            <div>
              <span className="font-semibold text-sm tracking-tight text-slate-950 block leading-tight">
                MedAlloc
              </span>
              <span className="text-[11px] text-slate-400 block tracking-normal mt-0.5">
                Emergency Resource Network
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-500">
            <a href="#live-search" className="hover:text-slate-950 transition-colors">Live search</a>
            <a href="#roles" className="hover:text-slate-950 transition-colors">Portals</a>
            <a href="#workflow" className="hover:text-slate-950 transition-colors">How it works</a>
            <a href="#network" className="hover:text-slate-950 transition-colors">Network</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-medium text-slate-700 hover:text-slate-950 hover:bg-slate-100 transition"
            >
              Login
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm shadow-emerald-600/20 transition active:scale-[0.98]"
            >
              Open portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full bg-emerald-100/40 blur-3xl" />
            <div className="absolute top-40 left-[-12%] h-[360px] w-[360px] rounded-full bg-slate-200/50 blur-3xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-16 sm:pt-24 pb-16 sm:pb-24 grid lg:grid-cols-[1.02fr_0.98fr] gap-14 lg:gap-20 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-black/[0.06] shadow-editorial-sm text-[11px] font-medium text-slate-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
                Mangaluru emergency network · Live
              </div>

              <div className="space-y-5">
                <h1 className="text-[2.75rem] leading-[1.02] sm:text-6xl lg:text-[4.1rem] font-semibold tracking-[-0.045em] text-slate-950">
                  Emergency resources, coordinated in real time.
                </h1>
                <p className="text-base sm:text-lg text-slate-500 leading-relaxed max-w-xl">
                  Raise an emergency request, match it to the nearest verified reserve, and follow
                  every step in real time.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm shadow-emerald-600/20 transition-all active:scale-[0.98]"
                >
                  Open portal
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#workflow"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-white hover:bg-slate-50 text-slate-900 text-sm font-medium border border-slate-200 shadow-editorial-sm transition-all active:scale-[0.98]"
                >
                  How it works
                </a>
              </div>
            </div>

            {/* Live console preview */}
            <div className="relative">
              <div className="absolute -inset-8 rounded-[3rem] bg-gradient-to-tr from-emerald-100/50 via-transparent to-slate-200/60 blur-2xl" aria-hidden="true" />

              <div className="relative rounded-[2rem] bg-white border border-black/[0.06] shadow-editorial-float p-5 sm:p-6">
                <div className="flex items-center justify-between pb-4 border-b border-black/[0.04]">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
                      <span className="text-[11px] font-medium text-slate-500 uppercase tracking-[0.14em]">
                        Live allocation queue
                      </span>
                    </div>
                    <p className="text-sm font-semibold tracking-tight text-slate-950 mt-1">
                      Mangaluru dispatch console
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-50 border border-black/[0.05] px-2 py-1 rounded-full">
                    AUTO-SYNC
                  </span>
                </div>

                <div className="py-3 space-y-2.5">
                  {QUEUE_PREVIEW.map((item) => (
                    <div
                      key={item.patient}
                      className="rounded-2xl border border-black/[0.04] bg-slate-50/50 hover:bg-white hover:shadow-editorial-sm transition-all p-3.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-900 truncate">
                              {item.patient}
                            </span>
                            <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full ${item.priorityClass}`}>
                              {item.priority}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{item.resource}</p>
                        </div>
                        <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full shrink-0 ${item.statusClass}`}>
                          <span className={`h-1 w-1 rounded-full ${item.dotClass}`} />
                          {item.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-4 border-t border-black/[0.04]">
                  <div className="rounded-xl bg-slate-50 border border-black/[0.03] p-3">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <BedDouble className="h-3 w-3" />
                      <span className="text-[10px] font-medium">ICU open</span>
                    </div>
                    <p className="text-lg font-semibold tracking-tight text-slate-950 mt-1">
                      {NETWORK_ICU}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-black/[0.03] p-3">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Droplet className="h-3 w-3" />
                      <span className="text-[10px] font-medium">Blood units</span>
                    </div>
                    <p className="text-lg font-semibold tracking-tight text-slate-950 mt-1">
                      {NETWORK_BLOOD.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-black/[0.03] p-3">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Stethoscope className="h-3 w-3" />
                      <span className="text-[10px] font-medium">Specialists</span>
                    </div>
                    <p className="text-lg font-semibold tracking-tight text-slate-950 mt-1">
                      {NETWORK_SPECIALISTS}
                    </p>
                  </div>
                </div>
              </div>

              {/* Floating detail cards */}
              <div className="absolute -top-16 -left-5 hidden lg:flex items-center gap-2.5 rounded-2xl bg-white border border-black/[0.06] shadow-editorial px-3.5 py-2.5">
                <div className="h-8 w-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-medium">Resource locked</p>
                  <p className="text-[11px] font-semibold text-slate-900">A+ Blood · 2 units</p>
                </div>
              </div>

              <div className="absolute -bottom-7 -right-5 hidden lg:flex items-center gap-2.5 rounded-2xl bg-slate-950 text-white shadow-editorial-float px-3.5 py-2.5">
                <Siren className="h-4 w-4 text-rose-400" />
                <div>
                  <p className="text-[10px] text-slate-400 font-medium">Critical request</p>
                  <p className="text-[11px] font-semibold">ETA 6 mins</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Search as the Home Screen */}
        <LiveResourceSearch />

        {/* Network stats */}
        <section id="network" className="border-y border-black/[0.04] bg-white/60">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8">
            {NETWORK_STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold tracking-tight text-slate-950">{stat.value}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{stat.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Role selection */}
        <section id="roles" className="max-w-7xl mx-auto px-6 lg:px-8 py-20 sm:py-28">
          <div className="max-w-2xl space-y-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
              Choose your portal
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-slate-950">
              Four portals. One coordinated emergency network.
            </h2>
            <p className="text-sm sm:text-base text-slate-500 leading-relaxed">
              Dedicated workspaces for Citizens, Hospital Staff, Blood Banks, and Regional Health Admins.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mt-10">
            <button
              type="button"
              onClick={() => router.push('/login?role=citizen')}
              className="group text-left rounded-[2rem] bg-white border border-black/[0.06] shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 sm:p-8 flex flex-col justify-between min-h-[340px] cursor-pointer"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between">
                  <div className="h-12 w-12 rounded-2xl bg-slate-950 text-white flex items-center justify-center">
                    <UserRound className="h-5 w-5 stroke-[1.75]" />
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
                    For patients & families
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-semibold tracking-tight text-slate-950">
                    Citizen / Patient
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed max-w-md">
                    Submit an emergency request, follow its progress live, and find nearby
                    hospitals, blood banks, and emergency helplines.
                  </p>
                </div>

                <ul className="grid sm:grid-cols-2 gap-x-5 gap-y-2 text-xs text-slate-600">
                  {['Submit emergency requests', 'Track live status', 'Nearby hospitals', 'Blood bank availability', 'Emergency contacts', 'Personal request history'].map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-7 flex items-center justify-between border-t border-black/[0.04] mt-7">
                <span className="text-sm font-medium text-slate-950">Continue as Citizen</span>
                <span className="h-9 w-9 rounded-full bg-slate-950 text-white flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push('/login?role=hospital')}
              className="group text-left rounded-[2rem] bg-white border border-black/[0.06] shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 sm:p-8 flex flex-col justify-between min-h-[340px] cursor-pointer"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between">
                  <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
                    <Stethoscope className="h-5 w-5 stroke-[1.75]" />
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
                    For hospital teams
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-semibold tracking-tight text-slate-950">
                    Hospital Staff
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed max-w-md">
                    Review incoming requests, allocate resources, reconcile inventory, and
                    monitor network-wide capacity from one operational dashboard.
                  </p>
                </div>

                <ul className="grid sm:grid-cols-2 gap-x-5 gap-y-2 text-xs text-slate-600">
                  {['Incoming request queue', 'Resource allocation', 'Inventory management', 'Hospital network', 'Allocation ledger', 'Analytics & alerts'].map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-7 flex items-center justify-between border-t border-black/[0.04] mt-7">
                <span className="text-sm font-medium text-slate-950">Continue as Hospital Staff</span>
                <span className="h-9 w-9 rounded-full bg-emerald-600 text-white flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push('/login?role=blood_bank')}
              className="group text-left rounded-[2rem] bg-white border border-black/[0.06] shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 sm:p-8 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="h-12 w-12 rounded-2xl bg-rose-600 text-white flex items-center justify-center">
                    <Droplet className="h-5 w-5 stroke-[1.75]" />
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
                    For blood banks
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-semibold tracking-tight text-slate-950">Blood Bank Desk</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Manage Whole Blood, Packed RBC, Platelets, and Plasma reserves plus ABO/Rh donor compatibility matching.
                  </p>
                </div>
              </div>
              <div className="pt-6 flex items-center justify-between border-t border-black/[0.04] mt-6">
                <span className="text-sm font-medium text-slate-950">Continue as Blood Bank</span>
                <span className="h-9 w-9 rounded-full bg-rose-600 text-white flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push('/login?role=admin')}
              className="group text-left rounded-[2rem] bg-white border border-black/[0.06] shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 sm:p-8 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="h-12 w-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center">
                    <Building2 className="h-5 w-5 stroke-[1.75]" />
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
                    For health departments
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-semibold tracking-tight text-slate-950">Network Admin</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    Tune Min-Cost weights (α/β), trigger HMS live sync, monitor Google Maps & Groq AI, and run verification tests.
                  </p>
                </div>
              </div>
              <div className="pt-6 flex items-center justify-between border-t border-black/[0.04] mt-6">
                <span className="text-sm font-medium text-slate-950">Continue as Admin</span>
                <span className="h-9 w-9 rounded-full bg-blue-600 text-white flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="bg-white border-y border-black/[0.04]">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-20 sm:py-28">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 max-w-4xl">
              <div className="space-y-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-400">
                  The request lifecycle
                </p>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.035em] text-slate-950">
                  From emergency to resolution, every step is visible.
                </h2>
              </div>
              <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
                Citizens and hospital teams work from the same live record. No phone trees, no
                duplicated intake, no status guesswork.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-12">
              {WORKFLOW.map((item, index) => (
                <div key={item.step} className="relative rounded-2xl border border-black/[0.05] bg-[#fafafc] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-slate-400">{item.step}</span>
                    {index < WORKFLOW.length - 1 && (
                      <ChevronRight className="h-4 w-4 text-slate-300 hidden lg:block" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold tracking-tight text-slate-950">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-black/[0.04] bg-white/50">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <Image
              src="/medalloc-logo.png"
              alt="MedAlloc logo"
              width={32}
              height={28}
              className="h-7 w-auto rounded-md bg-white p-0.5 border border-black/[0.06] object-contain"
            />
            <span>MedAlloc · Emergency resource coordination</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              Mangaluru, Karnataka
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" />
              108 emergency
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
