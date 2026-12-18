import { PriorityLevel, RequestStatus } from './types';

/**
 * The four citizen-facing stages of an emergency request. Internal statuses
 * (Pending / Processing / Allocated / Completed) map onto this flow.
 */
export const REQUEST_FLOW: Array<{
  status: RequestStatus;
  label: string;
  description: string;
}> = [
  {
    status: 'Pending',
    label: 'Submitted',
    description: 'Request received by the emergency network',
  },
  {
    status: 'Processing',
    label: 'Processing',
    description: 'Hospital team reviewing resource availability',
  },
  {
    status: 'Allocated',
    label: 'Hospital Assigned',
    description: 'Resources reserved and facility confirmed',
  },
  {
    status: 'Completed',
    label: 'Completed',
    description: 'Patient received the requested resources',
  },
];

export const STATUS_LABELS: Record<RequestStatus, string> = {
  Pending: 'Submitted',
  Processing: 'Processing',
  Allocated: 'Hospital Assigned',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
};

export function getFlowStep(status: RequestStatus): number {
  switch (status) {
    case 'Pending':
      return 0;
    case 'Processing':
      return 1;
    case 'Allocated':
      return 2;
    case 'Completed':
      return 3;
    default:
      return -1;
  }
}

export function getStatusBadgeClass(status: RequestStatus): string {
  switch (status) {
    case 'Pending':
      return 'bg-[#f1ece6] text-stone-800 border border-stone-900/20';
    case 'Processing':
      return 'bg-[#efc19c]/75 text-stone-950 border border-stone-900/25';
    case 'Allocated':
      return 'bg-[#b7cbe3]/75 text-stone-950 border border-stone-900/25';
    case 'Completed':
      return 'bg-[#bed4a8]/75 text-stone-950 border border-stone-900/25';
    case 'Cancelled':
      return 'bg-[#edb9c4]/75 text-stone-950 border border-stone-900/25';
    default:
      return 'bg-[#f1ece6] text-stone-800 border border-stone-900/20';
  }
}

export function getStatusDotClass(status: RequestStatus): string {
  switch (status) {
    case 'Pending':
      return 'bg-neutral-400';
    case 'Processing':
      return 'bg-amber-500';
    case 'Allocated':
      return 'bg-blue-500';
    case 'Completed':
      return 'bg-emerald-500';
    case 'Cancelled':
      return 'bg-rose-500';
    default:
      return 'bg-neutral-400';
  }
}

export function getPriorityBadgeClass(priority: PriorityLevel): string {
  switch (priority) {
    case 'Critical':
      return 'bg-[#edb9c4]/85 text-stone-950 border border-stone-900/25';
    case 'High':
      return 'bg-[#efc19c]/85 text-stone-950 border border-stone-900/25';
    case 'Medium':
      return 'bg-[#b7cbe3]/85 text-stone-950 border border-stone-900/25';
    case 'Low':
      return 'bg-[#bed4a8]/80 text-stone-900 border border-stone-900/20';
    default:
      return 'bg-[#f1ece6] text-stone-700 border border-stone-900/20';
  }
}

export function getPriorityDotClass(priority: PriorityLevel): string {
  switch (priority) {
    case 'Critical':
      return 'bg-rose-500';
    case 'High':
      return 'bg-amber-500';
    case 'Medium':
      return 'bg-blue-500';
    case 'Low':
      return 'bg-neutral-400';
    default:
      return 'bg-neutral-400';
  }
}
