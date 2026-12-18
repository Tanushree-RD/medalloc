'use client';

import React from 'react';
import {
  Cpu,
  GitBranch,
  Network,
  Activity,
} from 'lucide-react';

export function AboutView() {
  const lifecycleSteps = [
    {
      num: '01',
      title: 'Clinical Triage Intake',
      desc: 'Patient urgency and vital resource requirements are logged into a shared regional queue.',
    },
    {
      num: '02',
      title: 'Acuity Ranking',
      desc: 'Critical life-threatening cases are automatically prioritized ahead of routine replenishment requests.',
    },
    {
      num: '03',
      title: 'Inventory Verification',
      desc: 'Regional hospitals are checked in real time to verify live blood stock, ICU beds, and critical medicines.',
    },
    {
      num: '04',
      title: 'Guaranteed Reservation',
      desc: 'The fastest available hospital is assigned, stock is reserved immediately, and an arrival estimate is shared.',
    },
  ];

  const algorithmicPillars = [
    {
      title: 'Urgency-First Queue',
      complexity: 'Triage Order',
      desc: 'Ensures critical trauma and emergency cases are served before standard requests.',
      icon: Activity,
    },
    {
      title: 'Live Stock Directory',
      complexity: 'Real-Time Sync',
      desc: 'Tracks blood groups, ICU bed availability, and essential medicines across participating hospitals.',
      icon: Network,
    },
    {
      title: 'Fastest Transit Routing',
      complexity: 'Road Network',
      desc: 'Finds the shortest road travel time between the patient location and stocked facilities.',
      icon: GitBranch,
    },
    {
      title: 'Balanced Hospital Matching',
      complexity: 'Smart Dispatch',
      desc: 'Balances travel time and remaining hospital reserves so nearby hubs are never needlessly drained.',
      icon: Cpu,
    },
  ];

  const networkCoverage = [
    {
      district: 'Pumpwell & Kuntikana',
      facilities: 'Indiana Hospital & Heart Institute, A.J. Hospital & Research Centre',
    },
    {
      district: 'Hampankatta & Kodailbail',
      facilities: 'KMC Hospital (Hampankatta & Attavar), Yenepoya Speciality Hospital',
    },
    {
      district: 'Kankanady',
      facilities: 'Father Muller Hospital, Unity Hospital',
    },
    {
      district: 'Deralakatte',
      facilities: 'Justice K.S. Hegde Charitable Hospital',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-16 pb-20">
      {/* 1. HERO MANIFESTO */}
      <section className="space-y-4 pt-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-600">
          <span>MedAlloc / Platform Architecture</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-slate-950 leading-[1.15]">
          The real-time coordination layer for emergency healthcare.
        </h1>

        <p className="text-base sm:text-lg text-slate-500 font-normal leading-relaxed max-w-3xl pt-1">
          When life-threatening trauma strikes, every second spent calling hospitals or querying siloed inventories costs lives. MedAlloc models regional healthcare resources as a dynamic, continuous network — algorithmically pairing patients with verified hospital stockpiles in sub-second time.
        </p>
      </section>

      {/* 2. THE PROBLEM & SOLUTION (Two-column editorial comparison) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-3xl p-7 border border-black/[0.04] shadow-editorial space-y-3">
          <span className="text-xs font-medium text-slate-400">
            Current Industry Paradigm
          </span>
          <h2 className="text-lg font-semibold tracking-tight text-slate-950">
            Siloed Systems & Verbal Dispatch
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Emergency medical services rely on telephone calls, manual whiteboard tracking, and disconnected hospital software. This causes critical ambulance diversions, stockouts during mass casualties, and preventable delays.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-7 border border-black/[0.04] shadow-editorial space-y-3">
          <span className="text-xs font-medium text-slate-400">
            The MedAlloc Model
          </span>
          <h2 className="text-lg font-semibold tracking-tight text-slate-950">
            Automated Resource Dispatch
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            A unified network where blood supplies, ICU beds, and emergency pharmaceuticals are cataloged in real time. Patients are dispatched according to clinical urgency, road transit time, and stock availability.
          </p>
        </div>
      </section>

      {/* 3. FOUR-PHASE OPERATIONAL LIFECYCLE */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-950">
            Dispatch Lifecycle
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal mt-1">
            How MedAlloc executes an emergency resource reservation in milliseconds.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {lifecycleSteps.map((step) => (
            <div
              key={step.num}
              className="bg-white rounded-3xl p-6 border border-black/[0.04] shadow-editorial space-y-3"
            >
              <span className="text-xs font-mono font-semibold text-slate-400">
                {step.num}
              </span>
              <h3 className="text-base font-semibold tracking-tight text-slate-950">
                {step.title}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ALGORITHMIC ARCHITECTURE */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-950">
            How Allocation Decisions Are Made
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal mt-1">
            Key coordination principles behind every MedAlloc dispatch.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {algorithmicPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="bg-white rounded-3xl p-6 border border-black/[0.04] shadow-editorial space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-800">
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                    {pillar.complexity}
                  </span>
                </div>

                <h3 className="text-sm font-semibold tracking-tight text-slate-950">
                  {pillar.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {pillar.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. NETWORK COVERAGE & DATA PROVENANCE */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-950">
            Mangaluru Network Coverage
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-normal mt-1">
            Seven participating hospitals connected across Mangaluru&apos;s emergency and tertiary
            care corridor.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {networkCoverage.map((entry) => (
            <div
              key={entry.district}
              className="bg-white rounded-3xl p-6 border border-black/[0.04] shadow-editorial space-y-2"
            >
              <h3 className="text-sm font-semibold tracking-tight text-slate-950">
                {entry.district}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {entry.facilities}
              </p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-black/[0.04] shadow-editorial space-y-2">
          <h3 className="text-sm font-semibold tracking-tight text-slate-950">
            Data provenance
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Facility profiles, specialties, consultant listings, and patient ratings reflect the
            published information of the participating Mangaluru hospitals. Bed counts, blood
            reserves, and medicine stock are maintained by hospital staff inside the MedAlloc
            workspace and reconciled whenever a resource is allocated.
          </p>
        </div>
      </section>
    </div>
  );
}
