'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock,
  ListChecks,
  MapPin,
  Package,
  Play,
  Search,
  UserRound,
} from 'lucide-react';
import { AppPage, useMedAlloc } from '@/context/MedAllocContext';
import { EmergencyRequest, PriorityLevel } from '@/lib/types';
import {
  STATUS_LABELS,
  getPriorityBadgeClass,
  getPriorityDotClass,
  getStatusBadgeClass,
  getStatusDotClass,
} from '@/lib/status';

interface AllocationQueueViewProps {
  onNavigate: (page: AppPage) => void;
}

type QueueTab = 'Active' | 'Pending' | 'Processing' | 'Allocated' | 'Completed' | 'All';

const PRIORITY_ORDER: Record<PriorityLevel, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const QUEUE_STEPS = [
  { status: 'Pending', label: 'Submitted' },
  { status: 'Processing', label: 'Processing' },
  { status: 'Allocated', label: 'Assigned' },
  { status: 'Completed', label: 'Completed' },
];

export function AllocationQueueView({ onNavigate }: AllocationQueueViewProps) {
  const {
    requests,
    lowStockAlerts,
    startProcessingRequest,
    allocateRequest,
    completeRequest,
    openProcessModalWithData,
    globalSearchQuery,
  } = useMedAlloc();

  const [tab, setTab] = useState<QueueTab>('Active');
  const [search, setSearch] = useState('');

  const effectiveSearch = search || globalSearchQuery;

  const sortedRequests = [...requests].sort((a, b) => {
    const priorityDelta = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (priorityDelta !== 0) return priorityDelta;
    return b.createdAt - a.createdAt;
  });

  const matchesTab = (request: EmergencyRequest) => {
    if (tab === 'All') return true;
    if (tab === 'Active') {
      return (
        request.status === 'Pending' ||
        request.status === 'Processing' ||
        request.status === 'Allocated'
      );
    }
    return request.status === tab;
  };

  const filteredRequests = sortedRequests.filter((request) => {
    const matchesSearch =
      !effectiveSearch ||
      request.id.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      request.patientName.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      request.resource.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      (request.citizenName || '').toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      (request.assignedHospital || '').toLowerCase().includes(effectiveSearch.toLowerCase());

    return matchesTab(request) && matchesSearch;
  });

  const counts = {
    Active: requests.filter(
      (request) =>
        request.status === 'Pending' ||
        request.status === 'Processing' ||
        request.status === 'Allocated'
    ).length,
    Pending: requests.filter((request) => request.status === 'Pending').length,
    Processing: requests.filter((request) => request.status === 'Processing').length,
    Allocated: requests.filter((request) => request.status === 'Allocated').length,
    Completed: requests.filter((request) => request.status === 'Completed').length,
    All: requests.length,
  };

  const criticalQueue = requests.filter(
    (request) =>
      request.priority === 'Critical' &&
      (request.status === 'Pending' || request.status === 'Processing')
  );

  const handleAllocate = (request: EmergencyRequest) => {
    const result = allocateRequest(request.id);
    if (result) {
      openProcessModalWithData(result);
    } else {
      window.alert(
        'The request could not be allocated. Check that the request is still awaiting resources.'
      );
    }
  };

  const handleComplete = (request: EmergencyRequest) => {
    if (
      window.confirm(
        `Mark ${request.id} as completed? This closes the request for ${request.patientName} and updates the citizen's tracking page.`
      )
    ) {
      completeRequest(request.id);
    }
  };

  const getNextAction = (request: EmergencyRequest) => {
    if (request.status === 'Pending') {
      return (
        <button
          onClick={() => startProcessingRequest(request.id)}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-[11px] font-medium transition shrink-0"
        >
          <Play className="h-3 w-3" />
          Start processing
        </button>
      );
    }

    if (request.status === 'Processing') {
      return (
        <button
          onClick={() => handleAllocate(request)}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-[11px] font-medium transition shrink-0"
        >
          <Package className="h-3 w-3" />
          Allocate resources
        </button>
      );
    }

    if (request.status === 'Allocated') {
      return (
        <button
          onClick={() => handleComplete(request)}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-medium transition shrink-0"
        >
          <CheckCircle2 className="h-3 w-3" />
          Mark completed
        </button>
      );
    }

    if (request.status === 'Completed' && request.allocationId) {
      return (
        <button
          onClick={() =>
            openProcessModalWithData({
              requestId: request.id,
              allocationId: request.allocationId || `ALC-${request.id}`,
              patientName: request.patientName,
              resource: request.resource,
              quantity: request.quantity,
              priority: request.priority,
              assignedHospital: request.assignedHospital || request.originHospital,
              distanceKm: request.distanceKm ?? 0,
              estimatedArrivalTime: request.estimatedArrivalTime || 'Completed',
              timestamp: request.timestamp,
              availableUnits: 0,
              previousInventoryStock: 0,
              updatedInventoryStock: 0,
              reasonSelected: 'Allocation completed and archived in the dispatch ledger.',
              emergencyReason: request.emergencyReason || 'Emergency intake.',
              status: 'Completed',
            })
          }
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-neutral-100 hover:bg-neutral-950 hover:text-white text-[11px] font-medium text-neutral-700 transition shrink-0"
        >
          View details
          <ArrowRight className="h-3 w-3" />
        </button>
      );
    }

    return null;
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950">
            Allocation Queue
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-1 max-w-2xl leading-relaxed">
            Process incoming citizen requests, reserve resources from the closest verified
            facility, and close the loop with the patient.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] text-[11px] text-neutral-500 shadow-editorial-sm self-start sm:self-auto">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
          Live hospital queue
        </div>
      </div>

      {/* Queue stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Awaiting review', value: counts.Pending, tone: 'bg-neutral-100 text-neutral-700' },
          { label: 'In processing', value: counts.Processing, tone: 'bg-amber-50 text-amber-700' },
          { label: 'Awaiting completion', value: counts.Allocated, tone: 'bg-blue-50 text-blue-700' },
          { label: 'Completed', value: counts.Completed, tone: 'bg-emerald-50 text-emerald-700' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-5 space-y-3"
          >
            <div className={`h-8 w-8 rounded-full flex items-center justify-center ${stat.tone}`}>
              <ListChecks className="h-4 w-4" />
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight text-neutral-950">{stat.value}</p>
              <p className="text-[11px] text-neutral-400 mt-0.5">{stat.label}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Workflow strip */}
      <section className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-4 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-[560px]">
          {QUEUE_STEPS.map((step, index) => (
            <React.Fragment key={step.status}>
              <div className="flex items-center gap-2 shrink-0">
                <span className="h-6 w-6 rounded-full bg-neutral-950 text-white text-[9px] font-semibold flex items-center justify-center">
                  {index + 1}
                </span>
                <span className="text-[11px] font-medium text-neutral-700">{step.label}</span>
              </div>
              {index < QUEUE_STEPS.length - 1 && (
                <ChevronRight className="h-3.5 w-3.5 text-neutral-300 shrink-0" />
              )}
            </React.Fragment>
          ))}
          <span className="ml-auto text-[10px] text-neutral-400">
            {counts.Active} active request{counts.Active === 1 ? '' : 's'}
          </span>
        </div>
      </section>

      <div className="grid xl:grid-cols-[1fr_320px] gap-6 lg:gap-8 items-start">
        <div className="space-y-4 min-w-0">
          {/* Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Active', 'Pending', 'Processing', 'Allocated', 'Completed', 'All'] as QueueTab[]).map(
                (item) => (
                  <button
                    key={item}
                    onClick={() => setTab(item)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-medium transition ${
                      tab === item
                        ? 'bg-neutral-950 text-white shadow-2xs'
                        : 'bg-white border border-black/[0.05] text-neutral-600 hover:text-neutral-950'
                    }`}
                  >
                    {item} ({counts[item]})
                  </button>
                )
              )}
            </div>

            <div className="relative w-full md:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search queue..."
                className="w-full h-9 pl-9 pr-3 rounded-full bg-white border border-black/[0.06] text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 transition"
              />
            </div>
          </div>

          {/* Queue list */}
          <div className="space-y-3">
            {filteredRequests.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-black/[0.08] p-10 text-center space-y-2">
                <ListChecks className="h-6 w-6 text-neutral-300 mx-auto" />
                <p className="text-sm font-medium text-neutral-900">Queue is clear</p>
                <p className="text-xs text-neutral-500">
                  No requests match this filter. New citizen submissions appear here instantly.
                </p>
              </div>
            ) : (
              filteredRequests.map((request) => (
                <div
                  key={request.id}
                  className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm hover:shadow-editorial transition-all p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${getPriorityDotClass(
                            request.priority
                          )}`}
                        />
                        <span className="text-sm font-semibold tracking-tight text-neutral-950">
                          {request.patientName}
                        </span>
                        <span className="text-[10px] text-neutral-400">
                          {request.patientAge}y · {request.patientGender}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-400">{request.id}</span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${getPriorityBadgeClass(
                            request.priority
                          )}`}
                        >
                          {request.priority}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${getStatusBadgeClass(
                            request.status
                          )}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(
                              request.status
                            )}`}
                          />
                          {STATUS_LABELS[request.status]}
                        </span>
                      </div>

                      <p className="text-xs font-medium text-neutral-800">{request.resource}</p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-neutral-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-neutral-400" />
                          {request.patientLocation}
                        </span>
                        <span className="text-neutral-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <UserRound className="h-3 w-3 text-neutral-400" />
                          {request.citizenName || 'Hospital intake'}
                        </span>
                        <span className="text-neutral-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-neutral-400" />
                          {request.timestamp}
                        </span>
                      </div>

                      {request.assignedHospital && (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-medium text-blue-700">
                          <CheckCircle2 className="h-3 w-3" />
                          {request.assignedHospital}
                          {request.estimatedArrivalTime
                            ? ` · ETA ${request.estimatedArrivalTime}`
                            : ''}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                      {getNextAction(request)}
                    </div>
                  </div>

                  {request.status === 'Processing' && (
                    <div className="rounded-xl bg-amber-50/60 border border-amber-100 px-3 py-2 text-[10px] text-amber-800 flex items-center gap-1.5">
                      <Clock className="h-3 w-3 shrink-0" />
                      Resource availability reviewed. Allocate to the nearest facility with
                      confirmed stock.
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Side panel */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white border border-black/[0.05] shadow-editorial p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
                Queue health
              </h3>
              <span className="text-[10px] font-mono text-neutral-400">
                {counts.Active} active
              </span>
            </div>

            <div className="space-y-3">
              {[
                { label: 'Awaiting review', value: counts.Pending, total: Math.max(counts.All, 1), color: 'bg-neutral-800' },
                { label: 'Processing', value: counts.Processing, total: Math.max(counts.All, 1), color: 'bg-amber-500' },
                { label: 'Assigned', value: counts.Allocated, total: Math.max(counts.All, 1), color: 'bg-blue-500' },
                { label: 'Completed', value: counts.Completed, total: Math.max(counts.All, 1), color: 'bg-emerald-500' },
              ].map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-neutral-500">{row.label}</span>
                    <span className="font-medium text-neutral-800">{row.value}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${Math.round((row.value / row.total) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-black/[0.05] shadow-editorial p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
                Critical attention
              </h3>
              <span className="text-[10px] font-medium text-rose-600">
                {criticalQueue.length}
              </span>
            </div>

            {criticalQueue.length === 0 ? (
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                No critical requests are waiting for review.
              </p>
            ) : (
              <div className="space-y-2">
                {criticalQueue.slice(0, 3).map((request) => (
                  <div
                    key={request.id}
                    className="rounded-xl border border-rose-100 bg-rose-50/60 px-3 py-2.5"
                  >
                    <p className="text-[11px] font-semibold text-rose-900 truncate">
                      {request.patientName}
                    </p>
                    <p className="text-[10px] text-rose-700 mt-0.5 truncate">{request.resource}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-black/[0.05] shadow-editorial p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
                Stock alerts
              </h3>
              <span className="text-[10px] font-medium text-amber-600">
                {lowStockAlerts.length}
              </span>
            </div>

            {lowStockAlerts.length === 0 ? (
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                All tracked resources are above their safe reserve thresholds.
              </p>
            ) : (
              <div className="space-y-2">
                {lowStockAlerts.slice(0, 3).map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-xl border border-amber-100 bg-amber-50/60 px-3 py-2.5"
                  >
                    <p className="text-[11px] font-semibold text-amber-900 truncate">
                      {alert.resourceName}
                    </p>
                    <p className="text-[10px] text-amber-700 mt-0.5 truncate">
                      {alert.remainingStock} {alert.unit} · {alert.hospitalName}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => onNavigate('Inventory')}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 hover:text-neutral-950 transition"
            >
              Open inventory
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="rounded-2xl bg-neutral-950 text-white p-5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              Allocation rule
            </div>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Allocation reserves stock and updates the citizen&apos;s tracking page immediately.
              Mark a request completed only after the handover is confirmed.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
