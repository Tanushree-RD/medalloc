/**
 * Centralized API Endpoints Configuration
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const ENDPOINTS = {
  HEALTH: `${API_BASE_URL}/health`,
  DASHBOARD_STATS: `${API_BASE_URL}/api/dashboard/stats`,
  HOSPITALS: `${API_BASE_URL}/api/hospitals`,
  HOSPITAL_BY_ID: (id: string | number) => `${API_BASE_URL}/api/hospitals/${id}`,
  INVENTORY: `${API_BASE_URL}/api/inventory`,
  INVENTORY_ITEM: (id: string) => `${API_BASE_URL}/api/inventory/${encodeURIComponent(id)}`,
  BLOOD_COMPONENTS: (hospitalId: number) =>
    `${API_BASE_URL}/api/inventory/blood-components/${hospitalId}`,
  REQUESTS: `${API_BASE_URL}/api/requests`,
  REQUEST_PROCESS: (id: string) => `${API_BASE_URL}/api/requests/${encodeURIComponent(id)}/process`,
  REQUEST_ALLOCATE: (id: string) => `${API_BASE_URL}/api/requests/${encodeURIComponent(id)}/allocate`,
  REQUEST_COMPLETE: (id: string) => `${API_BASE_URL}/api/requests/${encodeURIComponent(id)}/complete`,
  REQUEST_CANCEL: (id: string) => `${API_BASE_URL}/api/requests/${encodeURIComponent(id)}/cancel`,
  ALLOCATE: `${API_BASE_URL}/api/allocate`,
  ANALYTICS: `${API_BASE_URL}/api/analytics`,
  FORECAST: `${API_BASE_URL}/api/analytics/forecast`,
  FORECAST_REFRESH: `${API_BASE_URL}/api/analytics/forecast/refresh`,
  ROUTING_ROUTE: (originId: number, destinationId: number) =>
    `${API_BASE_URL}/api/routing/route?originId=${originId}&destinationId=${destinationId}`,
  ROUTING_MATRIX: (originId: number) => `${API_BASE_URL}/api/routing/matrix?originId=${originId}`,
  HMS_STATUS: `${API_BASE_URL}/api/hms/status`,
  HMS_SYNC: `${API_BASE_URL}/api/hms/sync`,
  ADMIN_OVERVIEW: `${API_BASE_URL}/api/admin/overview`,
  ADMIN_SETTINGS: `${API_BASE_URL}/api/admin/settings`,
  ADMIN_RESET: `${API_BASE_URL}/api/admin/reset`,
  NOTIFICATIONS: `${API_BASE_URL}/api/notifications`,
  NOTIFICATIONS_READ_ALL: `${API_BASE_URL}/api/notifications/read-all`,
  EVENTS: `${API_BASE_URL}/api/events`,
} as const;

export default ENDPOINTS;
