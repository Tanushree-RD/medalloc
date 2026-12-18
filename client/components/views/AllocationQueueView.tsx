'use client';

import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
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

type QueueTab = 'Active' | 'Pending' | 'Processing' | 'Queued' | 'Allocated' | 'Completed' | 'All';

const PRIORITY_ORDER: Record<PriorityLevel, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

export function AllocationQueueView({ onNavigate }: AllocationQueueViewProps) {
  const {
    requests,
    hospitals,
    lowStockAlerts,
    startProcessingRequest,
    allocateRequest,
    completeRequest,
    openProcessModalWithData,
    globalSearchQuery,
  } = useMedAlloc();

  const [tab, setTab] = useState<QueueTab>('Active');
  const [search, setSearch] = useState('');
  const [partnerChoice, setPartnerChoice] = useState<Record<string, number>>({});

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
    if (tab === 'Queued') {
      return request.allocationStatus === 'Queued';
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
    Queued: requests.filter((request) => request.allocationStatus === 'Queued').length,
    Allocated: requests.filter((request) => request.status === 'Allocated').length,
    Completed: requests.filter((request) => request.status === 'Completed').length,
    All: requests.length,
  };

  const criticalQueue = requests.filter(
    (request) =>
      request.priority === 'Critical' &&
      (request.status === 'Pending' || request.status === 'Processing')
  );

  const distinctStockAlerts = Array.from(
    new Map(lowStockAlerts.map((alert) => [alert.resourceName, alert])).values()
  ).slice(0, 3);

  const handleAllocate = (request: EmergencyRequest, fulfillingHospitalId?: number) => {
    const result = allocateRequest(request.id, fulfillingHospitalId);
    if (result) {
      openProcessModalWithData(result);
    } else {
      window.alert(
        fulfillingHospitalId
          ? 'The selected partner hospital does not have enough stock for this request.'
          : 'The request could not be allocated. Check that stock is available across partner hospitals.'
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
    if (request.status === 'Pending' || request.status === 'Processing') {
      const partnerHospitals = hospitals.filter(
        (h) => !request.requestingHospitalId || h.id !== request.requestingHospitalId
      );
      const chosenId = partnerChoice[request.id] || 0;

      return (
        <div className="flex flex-wrap items-center gap-2 justify-end">
          {request.status === 'Pending' && (
            <button
              onClick={() => startProcessingRequest(request.id)}
              className="inline-flex items-center justify-center gap-1 h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold transition shrink-0"
            >
              <Play className="h-3 w-3" />
              Review
            </button>
          )}
          <select
            value={chosenId}
            onChange={(e) =>
              setPartnerChoice((prev) => ({ ...prev, [request.id]: Number(e.target.value) }))
            }
            aria-label="Choose fulfilling hospital"
            className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700 max-w-[170px]"
          >
            <option value={0}>Auto-match best hospital</option>
            {partnerHospitals.map((h) => (
              <option key={h.id} value={h.id}>
                From {h.shortName || h.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => handleAllocate(request, chosenId > 0 ? chosenId : undefined)}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition shrink-0"
          >
            <Package className="h-3 w-3" />
            {chosenId > 0 ? 'Allocate from Hospital' : 'Allocate resources'}
          </button>
        </div>
      );
    }

    if (request.status === 'Allocated') {
      return (
        <button
          onClick={() => handleComplete(request)}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition shrink-0"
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
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-slate-100 hover:bg-slate-950 hover:text-white text-[11px] font-semibold text-slate-700 transition shrink-0"
        >
          View details
          <ArrowRight className="h-3 w-3" />
        </button>
      );
    }

    return null;
  };

  return (
    <div className="space-y-6 pb-16 animate-rise">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Allocation Queue
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review, allocate, and close incoming emergency requests.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-500 shadow-editorial-sm self-start sm:self-auto">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
          {counts.Active} active
        </div>
      </div>

      <div className="grid xl:grid-cols-[1fr_320px] gap-6 items-start">
        <div className="space-y-4 min-w-0">
          {/* Filters */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['Active', 'Pending', 'Processing', 'Queued', 'Allocated', 'Completed', 'All'] as QueueTab[]).map(
                (item) => (
                  <button
                    key={item}
                    onClick={() => setTab(item)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                      tab === item
                        ? 'bg-slate-950 text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {item} ({counts[item]})
                  </button>
                )
              )}
            </div>

            <div className="relative w-full md:w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search queue..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/40 transition"
              />
            </div>
          </div>

          {/* Queue list */}
          <div className="space-y-3">
            {filteredRequests.length === 0 ? (
              <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center space-y-2">
                <ListChecks className="h-6 w-6 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-900">Queue is clear</p>
                <p className="text-xs text-slate-500">
                  No requests match this filter. New submissions appear here instantly.
                </p>
              </div>
            ) : (
              filteredRequests.map((request) => (
                <div
                  key={request.id}
                  className="rounded-2xl bg-white border border-slate-200/70 shadow-editorial-sm hover:shadow-editorial transition-all p-4 sm:p-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${getPriorityDotClass(
                            request.priority
                          )}`}
                        />
                        <span className="text-sm font-semibold tracking-tight text-slate-950">
                          {request.patientName}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {request.patientAge}y · {request.patientGender}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{request.id}</span>
                        {request.requestKind === 'hospital_transfer' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                            Hospital Request
                          </span>
                        )}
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

                      <p className="text-xs font-medium text-slate-800">{request.resource}</p>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {request.patientLocation}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <UserRound className="h-3 w-3 text-slate-400" />
                          {request.citizenName || 'Hospital intake'}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          {request.timestamp}
                        </span>
                      </div>

                      {request.assignedHospital && (
                        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-medium text-blue-700">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>{request.assignedHospital}</span>
                          {request.estimatedArrivalTime ? <span>· ETA {request.estimatedArrivalTime}</span> : null}
                        </div>
                      )}
                      {request.allocationStatus === 'Queued' && (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-medium text-amber-800">
                          Out of stock across network — held in priority queue
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                      {getNextAction(request)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Side panel */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white border border-slate-200/70 shadow-editorial-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight text-slate-950">
                Critical attention
              </h3>
              <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
                {criticalQueue.length}
              </span>
            </div>

            {criticalQueue.length === 0 ? (
              <p className="text-[11px] text-slate-400 leading-relaxed">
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

          <div className="rounded-2xl bg-white border border-slate-200/70 shadow-editorial-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-tight text-slate-950">
                Stock alerts
              </h3>
              <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                {distinctStockAlerts.length}
              </span>
            </div>

            {distinctStockAlerts.length === 0 ? (
              <p className="text-[11px] text-slate-400 leading-relaxed">
                All tracked resources are above their safe reserve thresholds.
              </p>
            ) : (
              <div className="space-y-2">
                {distinctStockAlerts.map((alert) => (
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
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 transition"
            >
              Open inventory
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
