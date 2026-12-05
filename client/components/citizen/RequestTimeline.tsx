'use client';

import React from 'react';
import { Check, XCircle } from 'lucide-react';
import { RequestStatus } from '@/lib/types';
import { REQUEST_FLOW, getFlowStep } from '@/lib/status';

interface RequestTimelineProps {
  status: RequestStatus;
  compact?: boolean;
}

export function RequestTimeline({ status, compact = false }: RequestTimelineProps) {
  const currentStep = getFlowStep(status);

  if (status === 'Cancelled') {
    return (
      <div className="rounded-xl border border-rose-100 bg-rose-50/70 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-700">
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        This request was cancelled before completion.
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-4">
        {REQUEST_FLOW.map((step, index) => {
          const isDone = index <= currentStep;
          const isCurrent = index === currentStep;

          return (
            <div key={step.status} className="relative flex flex-col items-center text-center px-1">
              {index < REQUEST_FLOW.length - 1 && (
                <div
                  className={`absolute top-3 left-1/2 w-full h-px ${
                    index < currentStep ? 'bg-slate-900' : 'bg-slate-200'
                  }`}
                  aria-hidden="true"
                />
              )}

              <div
                className={`relative z-10 h-6 w-6 rounded-full flex items-center justify-center border transition-colors ${
                  isDone
                    ? 'bg-slate-950 border-slate-950 text-white'
                    : 'bg-white border-slate-200 text-slate-300'
                } ${isCurrent ? 'ring-4 ring-slate-100' : ''}`}
              >
                {isDone ? (
                  <Check className="h-3 w-3 stroke-[3]" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                )}
              </div>

              <span
                className={`mt-2 text-[10px] sm:text-[11px] leading-tight ${
                  isCurrent
                    ? 'font-semibold text-slate-950'
                    : isDone
                    ? 'font-medium text-slate-700'
                    : 'text-slate-400'
                }`}
              >
                {step.label}
              </span>

              {!compact && (
                <span className="hidden sm:block text-[9px] text-slate-400 leading-snug mt-1 max-w-[110px]">
                  {step.description}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
