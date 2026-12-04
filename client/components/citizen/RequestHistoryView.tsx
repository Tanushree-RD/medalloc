'use client';

import React, { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  History,
  Search,
  XCircle,
} from 'lucide-react';
import { AppPage, useMedAlloc } from '@/context/MedAllocContext';
import { AllocationResultData, EmergencyRequest, RequestStatus } from '@/lib/types';
import {
  STATUS_LABELS,
  getPriorityBadgeClass,
  getPriorityDotClass,
  getStatusBadgeClass,
  getStatusDotClass,
} from '@/lib/status';

interface RequestHistoryViewProps {
  onNavigate: (page: AppPage) => void;
}

type HistoryTab = 'All' | 'Active' | 'Completed' | 'Cancelled';

const ACTIVE_STATUSES: RequestStatus[] = ['Pending', 'Processing', 'Allocated'];

export function RequestHistoryView({ onNavigate }: RequestHistoryViewProps) {
  const { myRequests, openProcessModalWithData, globalSearchQuery } = useMedAlloc();
  const [tab, setTab] = useState<HistoryTab>('All');
  const [search, setSearch] = useState('');

  const effectiveSearch = search || globalSearchQuery;

  const sortedRequests = [...myRequests].sort((a, b) => b.createdAt - a.createdAt);

  const filteredRequests = sortedRequests.filter((request) => {
    const matchesTab =
      tab === 'All' ||
      (tab === 'Active' && ACTIVE_STATUSES.includes(request.status)) ||
      (tab === 'Completed' && request.status === 'Completed') ||
      (tab === 'Cancelled' && request.status === 'Cancelled');

    const matchesSearch =
      !effectiveSearch ||
      request.id.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      request.resource.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      request.patientName.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      (request.assignedHospital || '').toLowerCase().includes(effectiveSearch.toLowerCase());

    return matchesTab && matchesSearch;
  });

  const counts = {
    All: sortedRequests.length,
    Active: sortedRequests.filter((request) => ACTIVE_STATUSES.includes(request.status)).length,
    Completed: sortedRequests.filter((request) => request.status === 'Completed').length,
    Cancelled: sortedRequests.filter((request) => request.status === 'Cancelled').length,
  };

  const handleOpenDetails = (request: EmergencyRequest) => {
    const result: AllocationResultData = {
      requestId: request.id,
      allocationId: request.allocationId || `ALC-${request.id.replace('REQ-', '')}`,
      patientName: request.patientName,
      resource: request.resource,
      quantity: request.quantity,
      priority: request.priority,
      assignedHospital: request.assignedHospital || request.originHospital,
      distanceKm: request.distanceKm ?? 0,
      estimatedArrivalTime: request.estimatedArrivalTime || 'Pending',
      timestamp: request.timestamp,
      availableUnits: 0,
      previousInventoryStock: 0,
      updatedInventoryStock: 0,
      reasonSelected: 'Allocation recorded through the MedAlloc dispatch engine.',
      emergencyReason: request.emergencyReason || request.emergencyNotes || 'Emergency intake.',
      status: request.status,
    };
    openProcessModalWithData(result);
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950">
            Request History
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-1 max-w-2xl leading-relaxed">
            Every request submitted from this account, with the latest hospital status and
            allocation details. Only your own requests are shown.
          </p>
        </div>
        <button
          onClick={() => onNavigate('Submit Emergency Request')}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium transition self-start sm:self-auto"
        >
          <Activity className="h-3.5 w-3.5" />
          New request
        </button>
      </div>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total requests', value: counts.All, icon: History },
          { label: 'Active', value: counts.Active, icon: Activity },
          { label: 'Completed', value: counts.Completed, icon: CheckCircle2 },
          { label: 'Cancelled', value: counts.Cancelled, icon: XCircle },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-4 flex items-center gap-3"
            >
              <div className="h-9 w-9 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center shrink-0">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-lg font-semibold tracking-tight text-neutral-950">
                  {stat.value}
                </p>
                <p className="text-[10px] text-neutral-400">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </section>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Active', 'Completed', 'Cancelled'] as HistoryTab[]).map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                tab === item
                  ? 'bg-neutral-950 text-white shadow-2xs'
                  : 'bg-white border border-black/[0.05] text-neutral-600 hover:text-neutral-950'
              }`}
            >
              {item} ({counts[item]})
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your requests..."
            className="w-full h-9 pl-9 pr-3 rounded-full bg-white border border-black/[0.06] text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 transition"
          />
        </div>
      </div>

      <div className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial overflow-hidden">
        {filteredRequests.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <History className="h-6 w-6 text-neutral-300 mx-auto" />
            <p className="text-sm font-medium text-neutral-900">No requests in this view</p>
            <p className="text-xs text-neutral-500">
              Submit an emergency request or switch to another filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.04]">
            {filteredRequests.map((request) => {
              const isActive = ACTIVE_STATUSES.includes(request.status);
              const canOpenDetails =
                Boolean(request.allocationId) ||
                request.status === 'Allocated' ||
                request.status === 'Completed';

              return (
                <div
                  key={request.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-neutral-50/60 transition"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${getPriorityDotClass(
                          request.priority
                        )}`}
                      />
                      <span className="text-sm font-semibold tracking-tight text-neutral-950">
                        {request.resource}
                      </span>
                      <span className="text-[10px] font-mono text-neutral-400">{request.id}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${getPriorityBadgeClass(
                          request.priority
                        )}`}
                      >
                        {request.priority}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500">
                      <span>For {request.patientName}</span>
                      <span className="text-neutral-300">•</span>
                      <span className="truncate">
                        {request.assignedHospital || request.originHospital}
                      </span>
                      <span className="text-neutral-300">•</span>
                      <span>{request.timestamp}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium ${getStatusBadgeClass(
                        request.status
                      )}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(request.status)}`}
                      />
                      {STATUS_LABELS[request.status]}
                    </span>

                    {isActive ? (
                      <button
                        onClick={() => onNavigate('Track Request Status')}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-neutral-100 hover:bg-neutral-950 hover:text-white text-[10px] font-medium text-neutral-700 transition"
                      >
                        Track
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ) : canOpenDetails ? (
                      <button
                        onClick={() => handleOpenDetails(request)}
                        className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-neutral-100 hover:bg-neutral-950 hover:text-white text-[10px] font-medium text-neutral-700 transition"
                      >
                        Details
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
