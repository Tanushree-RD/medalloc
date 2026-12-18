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
  Clock,
  Droplet,
  MapPin,
  Phone,
  Siren,
  Sparkles,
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
    statusClass: 'bg-[#bed4a8]/80 text-stone-950 border border-stone-900/25',
    dotClass: 'bg-stone-900',
    priority: 'Critical',
    priorityClass: 'bg-[#edb9c4]/85 text-stone-950 border border-stone-900/25',
  },
  {
    patient: 'Sunitha Nair',
    resource: 'Medical Oxygen · 50L',
    status: 'Processing',
    statusClass: 'bg-[#efc19c]/80 text-stone-950 border border-stone-900/25',
    dotClass: 'bg-stone-900',
    priority: 'High',
    priorityClass: 'bg-[#efc19c]/85 text-stone-950 border border-stone-900/25',
  },
  {
    patient: 'Imran Pasha',
    resource: 'ICU Bed · 1 bed',
    status: 'Submitted',
    statusClass: 'bg-[#b7cbe3]/80 text-stone-950 border border-stone-900/25',
    dotClass: 'bg-stone-700',
    priority: 'High',
    priorityClass: 'bg-[#efc19c]/85 text-stone-950 border border-stone-900/25',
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
    title: 'Request',
    pill: 'Hash Map · O(1)',
    pillClass: 'bg-[#b7cbe3]',
    description: 'Enter resource, quantity, blood group, and clinical urgency.',
  },
  {
    step: '02',
    title: 'Prioritize',
    pill: 'Priority Heap · O(log n)',
    pillClass: 'bg-[#edb9c4]',
    description: 'Most urgent request is served first; ties break by arrival time.',
  },
  {
    step: '03',
    title: 'Locate',
    pill: 'Dijkstra · O((V+E) log V)',
    pillClass: 'bg-[#efc19c]',
    description: 'Shortest road travel time to facilities holding verified stock.',
  },
  {
    step: '04',
    title: 'Match & Allocate',
    pill: 'Bipartite · Min-cost',
    pillClass: 'bg-[#bed4a8]',
    description: 'Optimal pairing by travel time and stock ratio, then live stock update.',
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
      <div className="min-h-screen ppt-mesh flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 rounded-full border-2 border-stone-900 border-t-transparent animate-spin" />
          <span className="text-xs font-medium text-stone-600">Preparing MedAlloc...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen ppt-mesh text-stone-900 font-sans antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-stone-900/15 bg-[#f7f2ec]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-18 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image
              src="/medalloc-logo.png"
              alt="MedAlloc logo"
              width={44}
              height={40}
              className="h-10 w-auto rounded-xl bg-white p-1 border border-stone-900/20 shadow-xs object-contain"
            />
            <div>
              <span className="font-serif font-semibold text-base tracking-tight text-stone-950 block leading-tight">
                MedAlloc
              </span>
              <span className="text-[10px] uppercase tracking-[0.16em] text-stone-500 block mt-0.5">
                Emergency Resource Network
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-600">
            <a href="#live-search" className="hover:text-stone-950 transition-colors">Live Search</a>
            <a href="#roles" className="hover:text-stone-950 transition-colors">Portals</a>
            <a href="#workflow" className="hover:text-stone-950 transition-colors">DSA Pipeline</a>
            <a href="#network" className="hover:text-stone-950 transition-colors">Network</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-stone-900/30 bg-[#fcf9f5]/80 text-xs font-medium text-stone-800 hover:bg-white transition"
            >
              Sign in
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 h-9 px-5 rounded-full bg-stone-900 hover:bg-stone-800 text-[#fcf9f5] text-xs font-semibold border border-stone-900 transition active:scale-[0.98]"
            >
              Open portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative overflow-hidden">
        {/* Decorative PPT corner arc */}
        <div
          className="pointer-events-none absolute -top-28 -left-24 h-72 w-72 rounded-full border border-stone-900/15"
          aria-hidden="true"
        />

        {/* Hero */}
        <section className="relative max-w-7xl mx-auto px-6 lg:px-8 pt-12 sm:pt-16 pb-10 grid lg:grid-cols-[1.04fr_0.96fr] gap-12 lg:gap-16 items-center">
          <div className="space-y-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#fcf9f5]/85 border border-stone-900/70 text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-800">
              <Sparkles className="h-3 w-3" />
              <span>Mangaluru Emergency Network · Live</span>
            </div>

            {/* PPT Title Pill Motif */}
            <div className="space-y-4">
              <div className="relative inline-flex items-center px-8 py-3.5 rounded-full border border-stone-900/80 bg-[#fcf9f5]/45">
                <span className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-medium tracking-[-0.02em] text-stone-950">
                  MedAlloc
                </span>
                <Sparkles className="h-5 w-5 text-stone-900 absolute -top-2.5 right-6 bg-[#f5efe9] rounded-full p-0.5" />
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.12] font-serif font-medium tracking-[-0.025em] text-stone-950">
                Right resource, right patient, right time.
              </h1>

              <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-xl">
                A DSA-driven dynamic system for prioritized allocation of blood, ICU capacity, and
                emergency medicines — powered by Priority Queue, Hash Map, Dijkstra routing, and
                Min-Cost Bipartite Matching.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#edb9c4]/85 border border-stone-900/70 text-xs font-medium text-stone-950">
                <Droplet className="h-3.5 w-3.5" />
                {NETWORK_BLOOD} Blood Units
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#b7cbe3]/85 border border-stone-900/70 text-xs font-medium text-stone-950">
                <BedDouble className="h-3.5 w-3.5" />
                {NETWORK_ICU} ICU Beds Open
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#bed4a8]/85 border border-stone-900/70 text-xs font-medium text-stone-950">
                <CheckCircle2 className="h-3.5 w-3.5" />
                7 Mangaluru Hubs
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-stone-900 hover:bg-stone-800 text-[#fcf9f5] text-sm font-semibold border border-stone-900 transition active:scale-[0.98]"
              >
                Open portal
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#live-search"
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-[#fcf9f5]/85 hover:bg-white text-stone-900 text-sm font-medium border border-stone-900/75 transition active:scale-[0.98]"
              >
                Search live stock
              </a>
            </div>
          </div>

          {/* PPT-styled Live Console Preview */}
          <div className="relative">
            <div className="rounded-3xl bg-[#fcf9f5]/85 backdrop-blur-md border border-stone-900/75 shadow-editorial-float p-5 sm:p-6">
              <div className="flex items-center justify-between pb-4 border-b border-stone-900/20">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-600 animate-breathing-dot" />
                    <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-[0.16em]">
                      Live allocation queue
                    </span>
                  </div>
                  <p className="font-serif text-lg font-medium tracking-tight text-stone-950 mt-0.5">
                    Mangaluru dispatch console
                  </p>
                </div>
                <span className="text-[10px] font-mono font-semibold text-stone-900 bg-[#c7bfe3]/75 border border-stone-900/60 px-2.5 py-1 rounded-full">
                  MIN-COST
                </span>
              </div>

              <div className="py-3.5 space-y-2.5">
                {QUEUE_PREVIEW.map((item) => (
                  <div
                    key={item.patient}
                    className="rounded-2xl border border-stone-900/25 bg-white/70 hover:bg-white transition-all p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-stone-950 truncate">
                            {item.patient}
                          </span>
                          <span className={`text-[9px] font-semibold px-2 py-0.5 rounded-full ${item.priorityClass}`}>
                            {item.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600 mt-0.5">{item.resource}</p>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${item.statusClass}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${item.dotClass}`} />
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-stone-900/15 flex items-center justify-between text-[11px] text-stone-600">
                <span className="font-mono">cost = α·travelTime + β·(1−stockRatio)</span>
                <span className="inline-flex items-center gap-1 font-medium text-stone-900">
                  <Siren className="h-3.5 w-3.5" />
                  Live
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Live Search as the Home Screen */}
        <LiveResourceSearch />

        {/* Network stats */}
        <section id="network" className="border-y border-stone-900/25 bg-[#fcf9f5]/55">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-9 grid grid-cols-2 lg:grid-cols-4 gap-8">
            {NETWORK_STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-[#fcf9f5] border border-stone-900/60 text-stone-900 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                  </div>
                  <div>
                    <p className="font-serif text-2xl font-medium tracking-tight text-stone-950">{stat.value}</p>
                    <p className="text-[11px] text-stone-600 mt-0.5 leading-snug">{stat.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Role selection */}
        <section id="roles" className="max-w-7xl mx-auto px-6 lg:px-8 py-16 sm:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-900/75">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-700">
                <Sparkles className="h-3 w-3" />
                <span>01 / Choose your portal</span>
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-stone-950">
                Four portals. One coordinated emergency network.
              </h2>
            </div>
            <span className="self-start md:self-auto px-4 py-1.5 rounded-full border border-stone-900/75 bg-[#fcf9f5]/70 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-800">
              Citizens · Hospitals · Blood Banks · Admin
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mt-10">
            <button
              type="button"
              onClick={() => router.push('/login?role=citizen')}
              className="group text-left rounded-3xl bg-[#fcf9f5]/85 backdrop-blur-md border border-stone-900/75 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3.5 py-1 rounded-full bg-[#b7cbe3] border border-stone-900/75 text-xs font-semibold text-stone-950">
                    01 · Citizen / Patient
                  </span>
                  <UserRound className="h-5 w-5 text-stone-800" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-serif text-2xl font-medium text-stone-950">
                    Citizen & Patient Portal
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Submit emergency requests, follow live status, inspect interactive road routes, and browse blood compatibility.
                  </p>
                </div>
              </div>
              <div className="pt-6 flex items-center justify-between border-t border-stone-900/15 mt-6">
                <span className="text-sm font-semibold text-stone-950">Continue as Citizen</span>
                <span className="h-9 w-9 rounded-full bg-stone-900 text-[#fcf9f5] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push('/login?role=hospital')}
              className="group text-left rounded-3xl bg-[#fcf9f5]/85 backdrop-blur-md border border-stone-900/75 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3.5 py-1 rounded-full bg-[#edb9c4] border border-stone-900/75 text-xs font-semibold text-stone-950">
                    02 · Hospital Staff
                  </span>
                  <Stethoscope className="h-5 w-5 text-stone-800" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-serif text-2xl font-medium text-stone-950">
                    Hospital Operations Console
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Manage prioritized triage queues, Min-Cost allocations, live inventory, and 7-day Groq AI shortage forecasting.
                  </p>
                </div>
              </div>
              <div className="pt-6 flex items-center justify-between border-t border-stone-900/15 mt-6">
                <span className="text-sm font-semibold text-stone-950">Continue as Hospital Staff</span>
                <span className="h-9 w-9 rounded-full bg-stone-900 text-[#fcf9f5] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push('/login?role=blood_bank')}
              className="group text-left rounded-3xl bg-[#fcf9f5]/85 backdrop-blur-md border border-stone-900/75 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3.5 py-1 rounded-full bg-[#efc19c] border border-stone-900/75 text-xs font-semibold text-stone-950">
                    03 · Blood Bank
                  </span>
                  <Droplet className="h-5 w-5 text-stone-800" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-serif text-2xl font-medium text-stone-950">
                    Blood Bank Desk
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Manage Whole Blood, Packed RBC, Platelets, and Plasma reserves plus ABO/Rh donor compatibility matching.
                  </p>
                </div>
              </div>
              <div className="pt-6 flex items-center justify-between border-t border-stone-900/15 mt-6">
                <span className="text-sm font-semibold text-stone-950">Continue as Blood Bank</span>
                <span className="h-9 w-9 rounded-full bg-stone-900 text-[#fcf9f5] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push('/login?role=admin')}
              className="group text-left rounded-3xl bg-[#fcf9f5]/85 backdrop-blur-md border border-stone-900/75 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3.5 py-1 rounded-full bg-[#bed4a8] border border-stone-900/75 text-xs font-semibold text-stone-950">
                    04 · Network Admin
                  </span>
                  <Building2 className="h-5 w-5 text-stone-800" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-serif text-2xl font-medium text-stone-950">
                    Command & Integrations
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Tune Min-Cost weights (α/β), trigger HMS live sync, monitor Google Maps & Groq AI, and run Slide 15 verification tests.
                  </p>
                </div>
              </div>
              <div className="pt-6 flex items-center justify-between border-t border-stone-900/15 mt-6">
                <span className="text-sm font-semibold text-stone-950">Continue as Admin</span>
                <span className="h-9 w-9 rounded-full bg-stone-900 text-[#fcf9f5] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* Workflow mirroring Slide 3 */}
        <section id="workflow" className="border-t border-stone-900/25 bg-[#fcf9f5]/45">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 sm:py-24">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-stone-900/75">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-700">
                  <Sparkles className="h-3 w-3" />
                  <span>02 / Solution: MedAlloc</span>
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-[-0.025em] text-stone-950">
                  Algorithmic allocation pipeline.
                </h2>
              </div>
              <span className="self-start md:self-auto px-4 py-1.5 rounded-full border border-stone-900/75 bg-[#fcf9f5]/70 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-800">
                Design Thinking / Define
              </span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
              {WORKFLOW.map((item) => (
                <div
                  key={item.step}
                  className="rounded-3xl border border-stone-900/70 bg-[#fcf9f5]/85 p-6 flex flex-col justify-between space-y-5 text-center"
                >
                  <div className="space-y-3">
                    <div className="mx-auto h-12 w-12 rounded-full border border-stone-900/80 bg-white flex items-center justify-center font-serif text-base font-semibold text-stone-950">
                      {item.step}
                    </div>
                    <h3 className="font-serif text-xl font-medium text-stone-950">{item.title}</h3>
                    <p className="text-xs text-stone-600 leading-relaxed">{item.description}</p>
                  </div>
                  <div>
                    <span
                      className={`inline-block px-3.5 py-1 rounded-full border border-stone-900/75 text-[11px] font-semibold text-stone-950 ${item.pillClass}`}
                    >
                      {item.pill}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-900/25 bg-[#fcf9f5]/70">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-600">
          <div className="flex items-center gap-2.5">
            <Image
              src="/medalloc-logo.png"
              alt="MedAlloc logo"
              width={32}
              height={28}
              className="h-7 w-auto rounded-md bg-white p-0.5 border border-stone-900/20 object-contain"
            />
            <span>MedAlloc · Team 9 · Emergency resource coordination</span>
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
