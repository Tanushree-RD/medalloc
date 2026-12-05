'use client';

import React from 'react';
import {
  Plus,
  ChevronRight,
  ArrowRight,
  Droplet,
  BedDouble,
  Activity,
  AlertTriangle,
  Building2,
  ListChecks,
} from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';
import { useAuth } from '@/context/AuthContext';
import {
  STATUS_LABELS,
  getPriorityDotClass,
  getStatusBadgeClass,
  getStatusDotClass,
} from '@/lib/status';

interface DashboardViewProps {
  onNavigateToRequests: () => void;
  onNavigateToHospitals: () => void;
  onNavigateToInventory: () => void;
  onNavigateToQueue: () => void;
}

const PRIORITY_ORDER: Record<string, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function DashboardView({
  onNavigateToRequests,
  onNavigateToHospitals,
  onNavigateToInventory,
  onNavigateToQueue,
}: DashboardViewProps) {
  const { user } = useAuth();
  const { requests, hospitals, lowStockAlerts } = useMedAlloc();

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const activeRequests = requests
    .filter(
      (request) =>
        request.status === 'Pending' ||
        request.status === 'Processing' ||
        request.status === 'Allocated'
    )
    .sort((a, b) => {
      const priorityDelta = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      if (priorityDelta !== 0) return priorityDelta;
      return b.createdAt - a.createdAt;
    });

  const criticalRequestsCount = activeRequests.filter(
    (request) => request.priority === 'Critical'
  ).length;

  const totalBloodUnits = hospitals.reduce((total, hospital) => {
    return (
      total +
      Object.values(hospital.bloodAvailability || {}).reduce((sum, units) => sum + units, 0)
    );
  }, 0);

  const totalAvailableIcuBeds = hospitals.reduce(
    (total, hospital) => total + (hospital.icuBeds?.available || 0),
    0
  );

  const totalIcuBeds = hospitals.reduce(
    (total, hospital) => total + (hospital.icuBeds?.total || 0),
    0
  );

  const icuAvailablePercent = Math.round(
    (totalAvailableIcuBeds / (totalIcuBeds || 1)) * 100
  );

  const capacityHospitals = [...hospitals]
    .sort((a, b) => b.icuBeds.available - a.icuBeds.available)
    .slice(0, 5);

  const alertGroupMap = new Map<
    string,
    {
      resourceName: string;
      unit: string;
      hospitals: number;
      lowest: number;
      severity: 'Low' | 'Critical';
    }
  >();

  lowStockAlerts.forEach((alert) => {
    const existing = alertGroupMap.get(alert.resourceName);
    if (existing) {
      existing.hospitals += 1;
      existing.lowest = Math.min(existing.lowest, alert.remainingStock);
      if (alert.severity === 'Critical') existing.severity = 'Critical';
    } else {
      alertGroupMap.set(alert.resourceName, {
        resourceName: alert.resourceName,
        unit: alert.unit,
        hospitals: 1,
        lowest: alert.remainingStock,
        severity: alert.severity,
      });
    }
  });

  const alertGroups = Array.from(alertGroupMap.values())
    .sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'Critical' ? -1 : 1))
    .slice(0, 4);

  const metrics = [
    {
      label: 'Blood units',
      value: totalBloodUnits.toLocaleString('en-IN'),
      hint: 'Across participating hospitals',
      icon: Droplet,
      tone: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'ICU beds free',
      value: totalAvailableIcuBeds,
      hint: `${icuAvailablePercent}% of ${totalIcuBeds} beds available`,
      icon: BedDouble,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Active requests',
      value: activeRequests.length,
      hint: 'In triage or routing',
      icon: Activity,
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Critical',
      value: criticalRequestsCount,
      hint: 'Need immediate attention',
      icon: AlertTriangle,
      tone: 'bg-orange-50 text-orange-600',
    },
  ];

  return (
    <div className="space-y-8 pb-16 animate-rise">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pt-1">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
            Live network
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            {getGreeting()}, {user?.name || 'Dispatch Officer'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {activeRequests.length} active request{activeRequests.length === 1 ? '' : 's'} across{' '}
            {hospitals.length} connected hospitals
            {user?.hospitalName ? ` · ${user.hospitalName}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={onNavigateToQueue}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-medium text-[13px] border border-slate-200 shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            <ListChecks className="h-4 w-4" />
            Queue
          </button>

          <button
            onClick={onNavigateToRequests}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[13px] shadow-sm shadow-emerald-600/20 transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.25]" />
            New request
          </button>
        </div>
      </section>

      {/* KPI cards */}
      <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="bg-white rounded-2xl p-5 border border-slate-200/70 shadow-editorial-sm hover:shadow-editorial transition-all duration-200"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{metric.label}</span>
                <div
                  className={`h-8 w-8 rounded-lg flex items-center justify-center ${metric.tone}`}
                >
                  <Icon className="h-4 w-4 stroke-[1.9]" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
                {metric.value}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">{metric.hint}</p>
            </div>
          );
        })}
      </section>

      {/* Main content */}
      <section className="grid xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 items-start">
        {/* Active requests */}
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-editorial-sm overflow-hidden">
          <div className="flex items-center justify-between gap-4 p-5 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                Active requests
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sorted by acuity, then most recent
              </p>
            </div>
            <button
              onClick={onNavigateToQueue}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 transition shrink-0"
            >
              Open queue
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeRequests.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto h-10 w-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <Activity className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-slate-900 mt-3">No active requests</p>
              <p className="text-xs text-slate-500 mt-1">
                New emergency requests will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeRequests.slice(0, 5).map((request) => (
                <div
                  key={request.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition group"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${getPriorityDotClass(
                          request.priority
                        )}`}
                      />
                      <span className="text-[13px] font-semibold text-slate-900 truncate">
                        {request.patientName}
                      </span>
                      {request.patientAge && (
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {request.patientAge}y
                        </span>
                      )}
                      <span
                        className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 ${getStatusBadgeClass(
                          request.status
                        )}`}
                      >
                        <span
                          className={`h-1 w-1 rounded-full ${getStatusDotClass(request.status)}`}
                        />
                        {STATUS_LABELS[request.status]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      <span className="font-medium text-slate-700">{request.resource}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      {request.assignedHospital || request.originHospital}
                      <span className="mx-1.5 text-slate-300">·</span>
                      {request.timestamp}
                    </p>
                  </div>

                  <button
                    onClick={() => onNavigateToQueue()}
                    className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-slate-100 group-hover:bg-slate-950 group-hover:text-white text-[11px] font-medium text-slate-600 transition shrink-0 cursor-pointer"
                  >
                    Review
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeRequests.length > 5 && (
            <button
              onClick={onNavigateToQueue}
              className="w-full py-3 text-[11px] font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-50 border-t border-slate-100 transition"
            >
              View {activeRequests.length - 5} more request
              {activeRequests.length - 5 === 1 ? '' : 's'}
            </button>
          )}
        </div>

        {/* Right rail */}
        <div className="space-y-5">
          {/* Alerts */}
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-editorial-sm overflow-hidden">
            <div className="flex items-center justify-between gap-3 p-5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                  Needs attention
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Stock below safe reserve
                </p>
              </div>
              {lowStockAlerts.length > 0 && (
                <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 px-2 py-1 rounded-md">
                  {lowStockAlerts.length}
                </span>
              )}
            </div>

            {alertGroups.length === 0 ? (
              <div className="p-5 flex items-center gap-2.5 text-xs text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                All stock levels are healthy
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {alertGroups.map((alert) => (
                  <div
                    key={alert.resourceName}
                    className="px-5 py-3 flex items-start gap-3"
                  >
                    <div
                      className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        alert.severity === 'Critical'
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {alert.resourceName}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {alert.hospitals} hospital{alert.hospitals === 1 ? '' : 's'} · lowest{' '}
                        {alert.lowest} {alert.unit}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={onNavigateToInventory}
              className="w-full py-3 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 border-t border-slate-100 transition"
            >
              Open inventory
            </button>
          </div>

          {/* Capacity */}
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-editorial-sm overflow-hidden">
            <div className="flex items-center justify-between gap-3 p-5 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                  Hospital capacity
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">ICU beds free</p>
              </div>
              <button
                onClick={onNavigateToHospitals}
                className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 transition shrink-0"
              >
                View all
              </button>
            </div>

            <div className="p-5 space-y-4">
              {capacityHospitals.map((hospital) => {
                const occupied = hospital.icuBeds.total - hospital.icuBeds.available;
                const occupancyPercent = Math.round(
                  (occupied / (hospital.icuBeds.total || 1)) * 100
                );
                return (
                  <div key={hospital.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-slate-700 truncate inline-flex items-center gap-1.5">
                        <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                        {hospital.shortName || hospital.name}
                      </span>
                      <span className="font-mono text-slate-500 shrink-0">
                        {hospital.icuBeds.available}/{hospital.icuBeds.total}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          occupancyPercent >= 90
                            ? 'bg-rose-500'
                            : occupancyPercent >= 75
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${occupancyPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
