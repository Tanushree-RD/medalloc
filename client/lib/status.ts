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
      return 'bg-neutral-100 text-neutral-700';
    case 'Processing':
      return 'bg-amber-50 text-amber-700';
    case 'Allocated':
      return 'bg-blue-50 text-blue-700';
    case 'Completed':
      return 'bg-emerald-50 text-emerald-700';
    case 'Cancelled':
      return 'bg-rose-50 text-rose-700';
    default:
      return 'bg-neutral-100 text-neutral-700';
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
      return 'bg-rose-50 text-rose-700';
    case 'High':
      return 'bg-amber-50 text-amber-700';
    case 'Medium':
      return 'bg-blue-50 text-blue-700';
    case 'Low':
      return 'bg-neutral-100 text-neutral-600';
    default:
      return 'bg-neutral-100 text-neutral-600';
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
