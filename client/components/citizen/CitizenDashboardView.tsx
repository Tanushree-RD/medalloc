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
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
}> = [
  {
    page: 'Submit Emergency Request',
    title: 'New request',
    icon: Plus,
    tone: 'bg-emerald-50 text-emerald-600',
  },
  {
    page: 'Track Request Status',
    title: 'Track status',
    icon: Activity,
    tone: 'bg-amber-50 text-amber-600',
  },
  {
    page: 'Nearby Hospitals',
    title: 'Nearby hospitals',
    icon: Building2,
    tone: 'bg-blue-50 text-blue-600',
  },
  {
    page: 'Available Blood Banks',
    title: 'Blood banks',
    icon: Droplet,
    tone: 'bg-rose-50 text-rose-600',
  },
  {
    page: 'Emergency Contacts',
    title: 'Emergency contacts',
    icon: Phone,
    tone: 'bg-violet-50 text-violet-600',
  },
  {
    page: 'Request History',
    title: 'Request history',
    icon: History,
    tone: 'bg-slate-100 text-slate-600',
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

  const stats = [
    {
      label: 'Active requests',
      value: activeRequests.length,
      hint: 'In the hospital queue',
      icon: Activity,
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Completed',
      value: completedRequests.length,
      hint: 'Successfully resolved',
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Hospitals',
      value: hospitals.length,
      hint: 'In the Mangaluru network',
      icon: Building2,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Blood units',
      value: totalBloodUnits,
      hint: 'Available across all groups',
      icon: Droplet,
      tone: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <div className="space-y-8 pb-16 animate-rise">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pt-1">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
            Citizen portal · Online
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            {getGreeting()}, {user?.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Submit an emergency request or check on care near you.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <a
            href="tel:108"
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-[13px] font-semibold transition active:scale-[0.98]"
          >
            <Phone className="h-4 w-4" />
            Call 108
          </a>
          <button
            onClick={() => onNavigate('Submit Emergency Request')}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-semibold shadow-sm shadow-emerald-600/20 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Siren className="h-4 w-4 stroke-[2.25]" />
            New request
          </button>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-editorial-sm hover:shadow-editorial transition-all duration-200"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{stat.label}</span>
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${stat.tone}`}>
                  <Icon className="h-4 w-4 stroke-[1.9]" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
                {stat.value}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">{stat.hint}</p>
            </div>
          );
        })}
      </section>

      {/* Live request */}
      {latestActive ? (
        <section className="rounded-2xl bg-white border border-slate-200/70 shadow-editorial-sm p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
                Active request
                <span className="font-mono normal-case tracking-normal text-slate-400">
                  · {latestActive.id}
                </span>
              </div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-950">
                {latestActive.resource}
              </h2>
              <p className="text-xs text-slate-500">
                {latestActive.patientName} · {latestActive.patientLocation}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium ${getPriorityBadgeClass(
                  latestActive.priority
                )}`}
              >
                {latestActive.priority}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium ${getStatusBadgeClass(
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

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
              {latestActive.assignedHospital ? (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  {latestActive.assignedHospital}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  Awaiting hospital review
                </span>
              )}
              {latestActive.estimatedArrivalTime && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  ETA {latestActive.estimatedArrivalTime}
                </span>
              )}
            </div>

            <button
              onClick={() => onNavigate('Track Request Status')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition self-start sm:self-auto"
            >
              Track request
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center space-y-3">
          <div className="mx-auto h-10 w-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-950">
              No active requests
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Your live status will appear here after you submit a request.
            </p>
          </div>
          <button
            onClick={() => onNavigate('Submit Emergency Request')}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Submit a request
          </button>
        </section>
      )}

      {/* Quick actions */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-tight text-slate-950">Quick actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.page}
                onClick={() => onNavigate(action.page)}
                className="group text-left bg-white rounded-xl p-3.5 border border-slate-200/70 shadow-editorial-sm hover:shadow-editorial hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${action.tone}`}>
                  <Icon className="h-4 w-4 stroke-[1.9]" />
                </div>
                <div className="flex items-center justify-between gap-2 mt-3">
                  <span className="text-xs font-semibold text-slate-900 leading-tight">
                    {action.title}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent requests + nearby hospitals */}
      <section className="grid lg:grid-cols-2 gap-5 items-start">
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-editorial-sm overflow-hidden">
          <div className="flex items-center justify-between gap-4 p-5 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                Recent requests
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Visible only to you and hospital staff</p>
            </div>
            <button
              onClick={() => onNavigate('Request History')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition shrink-0"
            >
              View all
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentRequests.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No requests submitted yet
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentRequests.map((request) => (
                <div
                  key={request.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {request.resource}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {request.assignedHospital || request.originHospital} · {request.timestamp}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-medium shrink-0 ${getStatusBadgeClass(
                      request.status
                    )}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(request.status)}`}
                    />
                    {STATUS_LABELS[request.status]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-editorial-sm overflow-hidden">
          <div className="flex items-center justify-between gap-4 p-5 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                Nearest hospitals
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Sorted by road distance</p>
            </div>
            <button
              onClick={() => onNavigate('Nearby Hospitals')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition shrink-0"
            >
              View all
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {nearestHospitals.map((hospital) => (
              <div key={hospital.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {hospital.shortName || hospital.name}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{hospital.location}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600">
                      <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                      {hospital.rating?.toFixed(1)}
                    </span>
                    <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
                      {hospital.distanceKm} km
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <BedDouble className="h-3 w-3 text-slate-400" />
                    {hospital.icuBeds.available} ICU
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplet className="h-3 w-3 text-slate-400" />
                    {Object.values(hospital.bloodAvailability).reduce((a, b) => a + b, 0)} blood
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <UserRound className="h-3 w-3 text-slate-400" />
                    {hospital.doctorsAvailable} doctors
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Emergency banner */}
      <section className="rounded-2xl bg-slate-950 text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-rose-500/20 blur-3xl" />
        <div className="relative flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/10 text-rose-300 flex items-center justify-center shrink-0">
            <Siren className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight">In a life-threatening emergency?</h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-xl">
              Call 108 immediately. Submit a MedAlloc request in parallel so hospitals can prepare,
              but do not wait for a status update before seeking help.
            </p>
          </div>
        </div>
        <a
          href="tel:108"
          className="relative inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-white text-slate-950 text-xs font-semibold hover:bg-slate-100 transition shrink-0"
        >
          <Phone className="h-4 w-4" />
          Call 108
        </a>
      </section>
    </div>
  );
}
