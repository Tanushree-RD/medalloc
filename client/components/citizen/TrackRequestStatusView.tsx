'use client';

import React, { useState } from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  Clock,
  Plus,
  Radio,
  Siren,
  XCircle,
} from 'lucide-react';
import { AppPage, useMedAlloc } from '@/context/MedAllocContext';
import { EmergencyRequest } from '@/lib/types';
import { RouteMapCard } from '@/components/maps/RouteMapCard';
import {
  STATUS_LABELS,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  getStatusDotClass,
} from '@/lib/status';
import { RequestTimeline } from './RequestTimeline';

interface TrackRequestStatusViewProps {
  onNavigate: (page: AppPage) => void;
}

function RequestCard({
  request,
  onCancel,
}: {
  request: EmergencyRequest;
  onCancel: (requestId: string) => void;
}) {
  const { hospitals } = useMedAlloc();
  const originHosp = hospitals.find((h) => h.name === request.originHospital) || hospitals[0];
  const destHosp = hospitals.find((h) => h.name === request.assignedHospital);
  const isActive =
    request.status === 'Pending' ||
    request.status === 'Processing' ||
    request.status === 'Allocated';

  return (
    <div className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono text-slate-400">{request.id}</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ${getPriorityBadgeClass(
                request.priority
              )}`}
            >
              {request.priority}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ${getStatusBadgeClass(
                request.status
              )}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(request.status)}`} />
              {STATUS_LABELS[request.status]}
            </span>
          </div>

          <h3 className="text-base font-semibold tracking-tight text-slate-950">
            {request.resource}
          </h3>
          <p className="text-[11px] text-slate-500">
            For {request.patientName} · {request.patientLocation} · {request.timestamp}
          </p>
        </div>

        {isActive && (request.status === 'Pending' || request.status === 'Processing') && (
          <button
            onClick={() => onCancel(request.id)}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11px] font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-black/[0.06] transition self-start shrink-0"
          >
            <XCircle className="h-3.5 w-3.5" />
            Cancel request
          </button>
        )}
      </div>

      <RequestTimeline status={request.status} />

      <div className="grid sm:grid-cols-3 gap-3 pt-4 border-t border-black/[0.04]">
        <div className="rounded-xl bg-slate-50/70 border border-black/[0.03] px-3 py-2.5">
          <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-slate-400">
            Current stage
          </p>
          <p className="text-xs font-medium text-slate-900 mt-1">
            {request.status === 'Pending'
              ? request.allocationStatus === 'Queued'
                ? 'Queued — awaiting stock'
                : 'Waiting for hospital review'
              : request.status === 'Processing'
              ? 'Resources being verified'
              : request.status === 'Allocated'
              ? 'Hospital and stock reserved'
              : 'Resources delivered'}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50/70 border border-black/[0.03] px-3 py-2.5">
          <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-slate-400">
            Assigned hospital
          </p>
          <p className="text-xs font-medium text-slate-900 mt-1 truncate">
            {request.assignedHospital || 'Not assigned yet'}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50/70 border border-black/[0.03] px-3 py-2.5">
          <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-slate-400">
            ETA / allocation
          </p>
          <p className="text-xs font-medium text-slate-900 mt-1">
            {request.estimatedArrivalTime
              ? `${request.estimatedArrivalTime} · ${request.allocationId || 'Pending ID'}`
              : 'Awaiting allocation'}
          </p>
        </div>
      </div>

      {request.status === 'Allocated' && request.assignedHospital && (
        <div className="space-y-3">
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-3.5 py-3 flex items-start gap-2.5">
            <Building2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-blue-800 leading-relaxed">
              Your resources are reserved at <strong>{request.assignedHospital}</strong>. Please
              proceed to the facility or await the hospital team&apos;s handover instructions.
            </p>
          </div>
          {destHosp && (
            <RouteMapCard
              originHospital={originHosp}
              destinationHospital={destHosp}
              fallbackDistanceKm={request.distanceKm ?? 0}
              fallbackEtaMins={request.travelTimeMins}
            />
          )}
        </div>
      )}
    </div>
  );
}

export function TrackRequestStatusView({ onNavigate }: TrackRequestStatusViewProps) {
  const { myRequests, cancelRequest } = useMedAlloc();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const sortedRequests = [...myRequests].sort((a, b) => b.createdAt - a.createdAt);
  const activeRequests = sortedRequests.filter(
    (request) =>
      request.status === 'Pending' ||
      request.status === 'Processing' ||
      request.status === 'Allocated'
  );
  const resolvedRequests = sortedRequests.filter(
    (request) => request.status === 'Completed' || request.status === 'Cancelled'
  );

  const handleCancel = (requestId: string) => {
    if (
      window.confirm(
        'Cancel this emergency request? Hospital staff will stop processing it and the reserved resources will be released.'
      )
    ) {
      setCancellingId(requestId);
      cancelRequest(requestId);
      window.setTimeout(() => setCancellingId(null), 400);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Track Request Status
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Follow each request from submission to completion.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] text-[11px] text-slate-500 shadow-editorial-sm">
            <Radio className="h-3.5 w-3.5 text-emerald-600" />
            Live updates
          </span>
          <button
            onClick={() => onNavigate('Submit Emergency Request')}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-medium transition"
          >
            <Plus className="h-3.5 w-3.5" />
            New request
          </button>
        </div>
      </div>

      {activeRequests.length === 0 && resolvedRequests.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-black/[0.08] p-10 sm:p-14 text-center space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
            <Activity className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold tracking-tight text-slate-950">
              Nothing to track yet
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Submit an emergency request and its live progress will appear here.
            </p>
          </div>
          <button
            onClick={() => onNavigate('Submit Emergency Request')}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-xs font-medium transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Submit a request
          </button>
        </div>
      ) : (
        <>
          {activeRequests.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-slate-950">
                    Active requests
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {activeRequests.length} request{activeRequests.length === 1 ? '' : 's'} in the
                    hospital queue
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  Auto-synced
                </span>
              </div>

              <div className="space-y-4">
                {activeRequests.map((request) => (
                  <div
                    key={request.id}
                    className={cancellingId === request.id ? 'opacity-60 transition-opacity' : ''}
                  >
                    <RequestCard request={request} onCancel={handleCancel} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {resolvedRequests.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-slate-950">
                  Recently resolved
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Completed and cancelled requests from this account
                </p>
              </div>

              <div className="space-y-3">
                {resolvedRequests.slice(0, 5).map((request) => (
                  <div
                    key={request.id}
                    className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                          request.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {request.status === 'Completed' ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {request.resource}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            {request.id}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {request.assignedHospital || request.originHospital} · {request.timestamp}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium self-start sm:self-auto ${getStatusBadgeClass(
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

              <button
                onClick={() => onNavigate('Request History')}
                className="text-xs font-medium text-slate-500 hover:text-slate-950 transition"
              >
                View full request history
              </button>
            </section>
          )}
        </>
      )}

      <div className="rounded-2xl bg-slate-50 border border-black/[0.04] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-full bg-white border border-black/[0.04] text-slate-500 flex items-center justify-center shrink-0">
            <Siren className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">
              Status updates do not replace emergency care.
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              If the patient&apos;s condition worsens, call 108 or go to the nearest emergency
              department immediately.
            </p>
          </div>
        </div>
        <a
          href="tel:108"
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-slate-950 text-white text-xs font-medium hover:bg-slate-800 transition shrink-0"
        >
          Call 108
        </a>
      </div>
    </div>
  );
}
