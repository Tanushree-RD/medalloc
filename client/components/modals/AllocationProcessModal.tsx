'use client';

import React from 'react';
import { PriorityLevel, AllocationResultData } from '@/lib/types';
import { X, CheckCircle2, Clock, Building2, Navigation, PackageCheck, AlertCircle } from 'lucide-react';

export interface AllocationProcessData {
  patientName: string;
  resource: string;
  quantity: number;
  priority: PriorityLevel;
  assignedHospital: string;
  distanceKm: number;
  estimatedArrivalTime: string;
  timestamp: string;
  allocationId: string;
  availableUnits?: number;
  previousInventoryStock?: number;
  updatedInventoryStock?: number;
  reasonSelected?: string;
  emergencyReason?: string;
}

interface AllocationProcessModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: AllocationResultData | AllocationProcessData | null;
}

const PRIORITY_LABELS: Record<PriorityLevel, string> = {
  Low: 'Low Priority',
  Medium: 'Medium Priority',
  High: 'High Priority',
  Critical: 'Critical Priority',
};

export function AllocationProcessModal({
  isOpen,
  onClose,
  data,
}: AllocationProcessModalProps) {
  if (!isOpen || !data) return null;

  const isQueued =
    ('allocationStatus' in data && data.allocationStatus === 'Queued') ||
    ('status' in data && data.status === 'Pending') ||
    !data.assignedHospital;

  const displayResource =
    'matchedResource' in data && data.matchedResource
      ? data.matchedResource
      : data.resource;

  const hasStockInfo =
    (data.availableUnits !== undefined && data.availableUnits > 0) ||
    (data.previousInventoryStock !== undefined && data.previousInventoryStock > 0);

  const etaText =
    'travelTimeMins' in data && typeof data.travelTimeMins === 'number' && data.travelTimeMins > 0
      ? `${data.travelTimeMins} mins`
      : data.estimatedArrivalTime || 'Pending';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/35 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="allocation-summary-title"
    >
      <div className="relative w-full max-w-lg bg-[#fcf9f5] border border-stone-900 rounded-2xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-stone-900/15">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border border-stone-900 px-2.5 py-0.5 text-[11px] font-semibold text-stone-900 ${
                  isQueued ? 'bg-[#efc19c]' : 'bg-[#bed4a8]'
                }`}
              >
                {isQueued ? (
                  <>
                    <Clock className="w-3 h-3" />
                    Queued
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    Allocated
                  </>
                )}
              </span>
              {data.allocationId && (
                <span className="text-[11px] font-mono text-stone-600">
                  {data.allocationId}
                </span>
              )}
            </div>
            <h2
              id="allocation-summary-title"
              className="text-xl font-serif font-semibold text-stone-900 tracking-tight"
            >
              Allocation Summary
            </h2>
            <p className="text-xs text-stone-600 mt-0.5">
              Patient: <span className="font-semibold text-stone-900">{data.patientName}</span> ·{' '}
              {PRIORITY_LABELS[data.priority]}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-900/5 transition-colors"
            aria-label="Close summary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Assigned Hospital Banner */}
          <div className="rounded-xl border border-stone-900/20 bg-white/80 p-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-9 h-9 rounded-lg border border-stone-900 flex items-center justify-center shrink-0 ${
                  isQueued ? 'bg-[#efc19c]' : 'bg-[#b7cbe3]'
                }`}
              >
                {isQueued ? (
                  <AlertCircle className="w-4 h-4 text-stone-900" />
                ) : (
                  <Building2 className="w-4 h-4 text-stone-900" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider font-semibold text-stone-500">
                  {isQueued ? 'Queue Status' : 'Assigned Hospital'}
                </p>
                <p className="text-base font-semibold text-stone-900 mt-0.5">
                  {isQueued
                    ? 'Waiting for matching hospital stock'
                    : data.assignedHospital}
                </p>
                {data.reasonSelected && (
                  <p className="text-xs text-stone-600 mt-1">{data.reasonSelected}</p>
                )}
              </div>
            </div>
          </div>

          {/* Core Details Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-stone-900/15 bg-white/70 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-500">
                <PackageCheck className="w-3.5 h-3.5 text-stone-700" />
                <span>Resource &amp; Quantity</span>
              </div>
              <p className="text-sm font-semibold text-stone-900 mt-1">
                {displayResource}
              </p>
              <p className="text-xs text-stone-600 mt-0.5">
                {data.quantity} {data.quantity === 1 ? 'unit' : 'units'} requested
              </p>
            </div>

            <div className="rounded-xl border border-stone-900/15 bg-white/70 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-500">
                <Navigation className="w-3.5 h-3.5 text-stone-700" />
                <span>Distance &amp; ETA</span>
              </div>
              {isQueued ? (
                <>
                  <p className="text-sm font-semibold text-stone-900 mt-1">In Queue</p>
                  <p className="text-xs text-stone-600 mt-0.5">Auto-assigns on restock</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-stone-900 mt-1">{etaText}</p>
                  <p className="text-xs text-stone-600 mt-0.5">
                    {data.distanceKm > 0 ? `${data.distanceKm} km away` : 'On-site / Immediate'}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Optional Stock Update */}
          {!isQueued && hasStockInfo && (
            <div className="rounded-xl border border-stone-900/15 bg-[#f4efe7] px-4 py-3 flex items-center justify-between text-xs">
              <span className="text-stone-600 font-medium">Hospital Stock Reserved</span>
              <span className="font-mono font-semibold text-stone-900">
                {data.previousInventoryStock !== undefined &&
                data.updatedInventoryStock !== undefined &&
                data.previousInventoryStock > 0
                  ? `${data.previousInventoryStock} → ${data.updatedInventoryStock} units left`
                  : `${data.availableUnits} units available`}
              </span>
            </div>
          )}

          {data.emergencyReason && (
            <div className="rounded-xl border border-stone-900/10 bg-white/50 px-4 py-2.5 text-xs text-stone-700">
              <span className="font-semibold text-stone-900">Clinical note: </span>
              {data.emergencyReason}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#f4efe7]/70 border-t border-stone-900/15 flex items-center justify-between">
          <span className="text-[11px] text-stone-500">
            {data.timestamp ? new Date(data.timestamp).toLocaleString() : ''}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-stone-900 text-[#fcf9f5] rounded-full text-xs font-semibold hover:bg-stone-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
