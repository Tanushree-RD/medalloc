'use client';

import React from 'react';
import {
  Activity,
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Droplet,
  History,
  MapPin,
  Phone,
  Plus,
  Siren,
  Star,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AppPage, useMedAlloc } from '@/context/MedAllocContext';
import {
  STATUS_LABELS,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  getStatusDotClass,
} from '@/lib/status';
import { RequestTimeline } from './RequestTimeline';

interface CitizenDashboardViewProps {
  onNavigate: (page: AppPage) => void;
}

const QUICK_ACTIONS: Array<{
  page: AppPage;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    page: 'Submit Emergency Request',
    title: 'Submit a request',
    description: 'Raise an emergency request for blood, beds, oxygen, or medicine.',
    icon: Plus,
    accent: 'bg-neutral-950 text-white',
  },
  {
    page: 'Track Request Status',
    title: 'Track status',
    description: 'Follow your active request through every hospital stage.',
    icon: Activity,
    accent: 'bg-amber-50 text-amber-700',
  },
  {
    page: 'Nearby Hospitals',
    title: 'Nearby hospitals',
    description: 'Compare ICU capacity and emergency facilities near you.',
    icon: Building2,
    accent: 'bg-blue-50 text-blue-700',
  },
  {
    page: 'Available Blood Banks',
    title: 'Blood banks',
    description: 'Check live blood group reserves across the hospital network.',
    icon: Droplet,
    accent: 'bg-rose-50 text-rose-700',
  },
  {
    page: 'Emergency Contacts',
    title: 'Emergency contacts',
    description: 'Ambulance, health helplines, and hospital emergency desks.',
    icon: Phone,
    accent: 'bg-emerald-50 text-emerald-700',
  },
  {
    page: 'Request History',
    title: 'Request history',
    description: 'Review every request you have submitted from this account.',
    icon: History,
    accent: 'bg-neutral-100 text-neutral-700',
  },
];

export function CitizenDashboardView({ onNavigate }: CitizenDashboardViewProps) {
  const { user } = useAuth();
  const { myRequests, hospitals } = useMedAlloc();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const activeRequests = myRequests.filter(
    (request) =>
      request.status === 'Pending' ||
      request.status === 'Processing' ||
      request.status === 'Allocated'
  );
  const completedRequests = myRequests.filter((request) => request.status === 'Completed');
  const latestActive = activeRequests[0];

  const totalBloodUnits = hospitals.reduce(
    (networkTotal, hospital) =>
      networkTotal +
      Object.values(hospital.bloodAvailability).reduce((sum, units) => sum + units, 0),
    0
  );

  const nearestHospitals = [...hospitals]
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);

  const recentRequests = myRequests.slice(0, 3);

  return (
    <div className="space-y-10 pb-16">
      {/* Hero */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-2">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-black/[0.05] text-xs font-medium text-neutral-600 shadow-editorial-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
            Citizen emergency portal · Network online
          </div>

          <div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-neutral-950">
              {getGreeting()}, {user?.name.split(' ')[0]}
            </h1>
            <p className="text-sm sm:text-base text-neutral-500 font-normal mt-1 leading-relaxed max-w-xl">
              Submit an emergency request, follow its live status, and find the nearest hospital
              or blood bank in the Mangaluru network.
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('Submit Emergency Request')}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white font-medium text-sm shadow-editorial transition-all duration-150 active:scale-[0.98] self-start sm:self-auto cursor-pointer"
        >
          <Siren className="h-4 w-4 stroke-[2]" />
          <span>Submit Emergency Request</span>
        </button>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-black/[0.04] shadow-editorial hover:shadow-editorial-hover transition-all duration-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Active Requests</span>
            <div className="h-8 w-8 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center">
              <Activity className="h-4 w-4 stroke-[1.75]" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-medium tracking-tight text-neutral-950">
              {activeRequests.length}
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">In the live hospital queue</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-black/[0.04] shadow-editorial hover:shadow-editorial-hover transition-all duration-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Completed</span>
            <div className="h-8 w-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4 stroke-[1.75]" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-medium tracking-tight text-neutral-950">
              {completedRequests.length}
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">Successfully resolved</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-black/[0.04] shadow-editorial hover:shadow-editorial-hover transition-all duration-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Nearby Hospitals</span>
            <div className="h-8 w-8 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center">
              <Building2 className="h-4 w-4 stroke-[1.75]" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-medium tracking-tight text-neutral-950">
              {hospitals.length}
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">Mangaluru emergency hubs</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-black/[0.04] shadow-editorial hover:shadow-editorial-hover transition-all duration-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500">Blood Units</span>
            <div className="h-8 w-8 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center">
              <Droplet className="h-4 w-4 stroke-[1.75]" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-medium tracking-tight text-neutral-950">
              {totalBloodUnits}
            </div>
            <p className="text-[11px] text-neutral-400 mt-1">Across all blood groups</p>
          </div>
        </div>
      </section>

      {/* Live request spotlight */}
      {latestActive ? (
        <section className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[11px] font-medium text-neutral-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
                Live request tracking
                <span className="font-mono text-neutral-400">· {latestActive.id}</span>
              </div>
              <h2 className="text-xl font-semibold tracking-tight text-neutral-950">
                {latestActive.resource}
              </h2>
              <p className="text-xs text-neutral-500">
                For {latestActive.patientName} · {latestActive.patientLocation}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${getPriorityBadgeClass(
                  latestActive.priority
                )}`}
              >
                {latestActive.priority} priority
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${getStatusBadgeClass(
                  latestActive.status
                )}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(latestActive.status)}`}
                />
                {STATUS_LABELS[latestActive.status]}
              </span>
            </div>
          </div>

          <RequestTimeline status={latestActive.status} />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-black/[0.04]">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-500">
              {latestActive.assignedHospital ? (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-neutral-400" />
                  {latestActive.assignedHospital}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-neutral-400" />
                  Awaiting hospital review
                </span>
              )}
              {latestActive.estimatedArrivalTime && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                  ETA {latestActive.estimatedArrivalTime}
                </span>
              )}
            </div>

            <button
              onClick={() => onNavigate('Track Request Status')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-950 hover:underline underline-offset-4 self-start sm:self-auto"
            >
              Open live tracking
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl bg-white border border-dashed border-black/[0.08] p-8 sm:p-10 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-neutral-100 text-neutral-500 flex items-center justify-center">
            <Activity className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold tracking-tight text-neutral-950">
              No active emergency requests
            </h2>
            <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
              When you submit a request, its live status will appear here and update as hospital
              staff process it.
            </p>
          </div>
          <button
            onClick={() => onNavigate('Submit Emergency Request')}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Submit a request
          </button>
        </section>
      )}

      {/* Quick actions */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-neutral-950">
            Citizen services
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Everything you need before, during, and after an emergency
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.page}
                onClick={() => onNavigate(action.page)}
                className="group text-left bg-white rounded-2xl p-5 border border-black/[0.04] shadow-editorial-sm hover:shadow-editorial hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`h-10 w-10 rounded-xl flex items-center justify-center ${action.accent}`}
                  >
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                  </div>
                  <ChevronRight className="h-4 w-4 text-neutral-300 group-hover:text-neutral-700 group-hover:translate-x-0.5 transition-all" />
                </div>
                <h3 className="text-sm font-semibold tracking-tight text-neutral-950 mt-4">
                  {action.title}
                </h3>
                <p className="text-[11px] text-neutral-500 leading-relaxed mt-1">
                  {action.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent requests + nearby hospitals */}
      <section className="grid lg:grid-cols-2 gap-8 lg:gap-10">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-neutral-950">
                Your recent requests
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">Only visible to you and hospital staff</p>
            </div>
            <button
              onClick={() => onNavigate('Request History')}
              className="text-xs font-medium text-neutral-500 hover:text-neutral-950 flex items-center gap-1 transition"
            >
              View all
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-3">
            {recentRequests.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white border border-black/[0.04] text-center text-xs text-neutral-400">
                You have not submitted any requests yet
              </div>
            ) : (
              recentRequests.map((request) => (
                <div
                  key={request.id}
                  className="bg-white rounded-2xl p-4 border border-black/[0.04] shadow-editorial-sm flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-neutral-900 truncate">
                        {request.resource}
                      </span>
                      <span className="text-[10px] font-mono text-neutral-400">{request.id}</span>
                    </div>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {request.assignedHospital || request.originHospital} · {request.timestamp}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-medium shrink-0 ${getStatusBadgeClass(
                      request.status
                    )}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(request.status)}`}
                    />
                    {STATUS_LABELS[request.status]}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-neutral-950">
                Nearest hospitals
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">Sorted by road distance from your location</p>
            </div>
            <button
              onClick={() => onNavigate('Nearby Hospitals')}
              className="text-xs font-medium text-neutral-500 hover:text-neutral-950 flex items-center gap-1 transition"
            >
              View all
              <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-3">
            {nearestHospitals.map((hospital) => (
              <div
                key={hospital.id}
                className="bg-white rounded-2xl p-4 border border-black/[0.04] shadow-editorial-sm space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-900 truncate">
                      {hospital.shortName || hospital.name}
                    </p>
                    <p className="text-[11px] text-neutral-400 truncate">{hospital.location}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 px-2 py-1 rounded-full">
                      {hospital.distanceKm} km
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600">
                      <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                      {hospital.rating?.toFixed(1)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-neutral-500">
                  <span className="inline-flex items-center gap-1">
                    <BedDouble className="h-3 w-3 text-neutral-400" />
                    {hospital.icuBeds.available} ICU
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplet className="h-3 w-3 text-neutral-400" />
                    {Object.values(hospital.bloodAvailability).reduce((a, b) => a + b, 0)} blood
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <UserRound className="h-3 w-3 text-neutral-400" />
                    {hospital.doctorsAvailable} doctors
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Emergency banner */}
      <section className="rounded-3xl bg-neutral-950 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative overflow-hidden">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-rose-500/20 blur-3xl" />
        <div className="relative flex items-start gap-4">
          <div className="h-11 w-11 rounded-2xl bg-white/10 border border-white/10 text-rose-300 flex items-center justify-center shrink-0">
            <Siren className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold tracking-tight">In a life-threatening emergency?</h2>
            <p className="text-xs text-neutral-400 mt-1 leading-relaxed max-w-xl">
              Call 108 for an ambulance immediately. Submit a MedAlloc request to coordinate
              hospital resources, but do not wait for a status update before seeking help.
            </p>
          </div>
        </div>
        <a
          href="tel:108"
          className="relative inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-white text-neutral-950 text-sm font-medium hover:bg-neutral-100 transition shrink-0"
        >
          <Phone className="h-4 w-4" />
          Call 108
        </a>
      </section>
    </div>
  );
}
