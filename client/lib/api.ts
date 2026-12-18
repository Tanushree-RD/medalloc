import { ENDPOINTS } from './endpoints';
import {
  DashboardStatsResponse,
  Hospital,
  InventoryResponse,
  EmergencyRequest,
  CreateRequestPayload,
  AllocationPayload,
  AllocationResponse,
  AnalyticsResponse,
  ApiError,
  RouteMetrics,
  ForecastResponseData,
  NotificationItem,
  InventoryItem,
  Settings,
  RegisterHospitalInput,
} from './types';

export type { AllocationPayload, AllocationResponse };

/**
 * Robust fetch wrapper handling JSON serialization, timeouts, and network failure diagnostics
 */
async function fetchClient<T>(url: string, options: RequestInit = {}, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.headers || {}),
      },
    });

    clearTimeout(id);

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const error: ApiError = {
        message: data?.error || data?.message || `HTTP ${response.status}: Request failed`,
        status: response.status,
        code: data?.code,
        details: data,
      };
      throw error;
    }

    return data as T;
  } catch (err: unknown) {
    clearTimeout(id);

    if (err && typeof err === 'object' && 'status' in err) {
      throw err;
    }

    const isAbort = (err as Error)?.name === 'AbortError';
    const networkError: ApiError = {
      message: isAbort
        ? `Request timed out after ${timeoutMs}ms. Please verify the Express backend is running on port 5000.`
        : `Network connection failed: ${(err as Error)?.message || 'Unable to reach backend service'}.`,
      code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      status: 0,
    };
    throw networkError;
  }
}

/**
 * Fetches real-time dashboard KPIs and aggregated metrics
 */
export async function getDashboardStats(): Promise<DashboardStatsResponse> {
  return fetchClient<DashboardStatsResponse>(ENDPOINTS.DASHBOARD_STATS);
}

/**
 * Fetches the list of all regional hospitals with inventory availability
 */
export async function getHospitals(): Promise<{ success: boolean; count: number; data: Hospital[] }> {
  return fetchClient<{ success: boolean; count: number; data: Hospital[] }>(ENDPOINTS.HOSPITALS);
}

export async function registerHospitalApi(
  payload: RegisterHospitalInput
): Promise<{ success: boolean; data: Hospital }> {
  return fetchClient<{ success: boolean; data: Hospital }>(ENDPOINTS.HOSPITALS, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Fetches live hospital inventory with categorized breakdown
 */
export async function getInventory(): Promise<InventoryResponse> {
  return fetchClient<InventoryResponse>(ENDPOINTS.INVENTORY);
}

/**
 * Fetches all registered emergency requests
 */
export async function getRequests(): Promise<{ success: boolean; count: number; data: EmergencyRequest[] }> {
  return fetchClient<{ success: boolean; count: number; data: EmergencyRequest[] }>(ENDPOINTS.REQUESTS);
}

/**
 * Registers an emergency patient request and triggers auto-allocation
 */
export async function createRequest(payload: CreateRequestPayload): Promise<{ success: boolean; data: EmergencyRequest }> {
  return fetchClient<{ success: boolean; data: EmergencyRequest }>(ENDPOINTS.REQUESTS, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Dispatches an emergency request directly through the C Allocation Engine
 * POST /api/allocate
 */
export async function allocateRequest(payload: AllocationPayload): Promise<AllocationResponse> {
  const formattedPayload = {
    patientName: payload.patientName,
    resource: payload.resource || payload.resourceType || 'A+ Blood',
    hospital: payload.hospital || payload.patientLocation || 'Indiana Hospital & Heart Institute',
    priority: payload.priority || 'High',
    quantity: payload.quantity || 1,
    bloodGroup: payload.bloodGroup,
    medicineName: payload.medicineName,
    requestKind: payload.requestKind,
    excludeHospitalId: payload.excludeHospitalId,
  };

  return fetchClient<AllocationResponse>(ENDPOINTS.ALLOCATE, {
    method: 'POST',
    body: JSON.stringify(formattedPayload),
  });
}

/**
 * Legacy compatibility helper for allocate
 */
export async function allocate(data: AllocationPayload): Promise<AllocationResponse> {
  return allocateRequest(data);
}

/**
 * Fetches live analytical and capacity utilization metrics for Recharts
 */
export async function getAnalytics(): Promise<AnalyticsResponse> {
  return fetchClient<AnalyticsResponse>(ENDPOINTS.ANALYTICS);
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    await fetchClient<{ status?: string }>(ENDPOINTS.HEALTH, {}, 1800);
    return true;
  } catch {
    return false;
  }
}

export async function getRoute(originId: number, destinationId: number): Promise<RouteMetrics & { success: boolean }> {
  return fetchClient<RouteMetrics & { success: boolean }>(
    ENDPOINTS.ROUTING_ROUTE(originId, destinationId),
    {},
    5000
  );
}

export async function getForecast(refresh = false): Promise<{
  success: boolean;
  status: { groqConfigured: boolean; model: string; provider: string };
  data: ForecastResponseData;
}> {
  return fetchClient(refresh ? ENDPOINTS.FORECAST_REFRESH : ENDPOINTS.FORECAST, {
    method: refresh ? 'POST' : 'GET',
  }, 10000);
}

export async function syncHmsFeedApi(updates?: unknown[]): Promise<{
  success: boolean;
  lastHmsSync: string;
  syncedCount: number;
  facilities: string[];
}> {
  return fetchClient(ENDPOINTS.HMS_SYNC, {
    method: 'POST',
    body: JSON.stringify({ updates: updates || [] }),
  });
}

export async function getAdminOverviewApi(): Promise<{
  success: boolean;
  data: {
    settings: Partial<Settings>;
    integrations: {
      cEngineBuilt: boolean;
      routing: { googleMapsConfigured: boolean; provider: string; cachedRoutes: number };
      forecasting: { groqConfigured: boolean; model: string; provider: string };
      hmsConnectedCount: number;
    };
    summary: Record<string, number>;
    notifications: NotificationItem[];
  };
}> {
  return fetchClient(ENDPOINTS.ADMIN_OVERVIEW, {}, 3000);
}

export async function updateAdminSettingsApi(payload: Partial<Settings>): Promise<{ success: boolean }> {
  return fetchClient(ENDPOINTS.ADMIN_SETTINGS, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function updateInventoryStockApi(id: string, stock: number): Promise<{ success: boolean; data: InventoryItem }> {
  return fetchClient(ENDPOINTS.INVENTORY_ITEM(id), {
    method: 'PATCH',
    body: JSON.stringify({ stock }),
  });
}

export async function updateBloodComponentsApi(
  hospitalId: number,
  bloodGroup: string,
  components: Record<string, number>
): Promise<{ success: boolean; data: Hospital }> {
  return fetchClient(ENDPOINTS.BLOOD_COMPONENTS(hospitalId), {
    method: 'POST',
    body: JSON.stringify({ bloodGroup, components }),
  });
}

export async function processRequestApi(id: string): Promise<{ success: boolean; data: EmergencyRequest }> {
  return fetchClient(ENDPOINTS.REQUEST_PROCESS(id), { method: 'POST' });
}

export async function allocateExistingRequestApi(
  id: string,
  fulfillingHospitalId?: number
): Promise<{ success: boolean; allocated: boolean; data: EmergencyRequest }> {
  return fetchClient(ENDPOINTS.REQUEST_ALLOCATE(id), {
    method: 'POST',
    body: fulfillingHospitalId ? JSON.stringify({ hospitalId: fulfillingHospitalId }) : undefined,
  });
}

export async function completeRequestApi(id: string): Promise<{ success: boolean; data: EmergencyRequest }> {
  return fetchClient(ENDPOINTS.REQUEST_COMPLETE(id), { method: 'POST' });
}

export async function cancelRequestApi(id: string): Promise<{ success: boolean; data: EmergencyRequest }> {
  return fetchClient(ENDPOINTS.REQUEST_CANCEL(id), { method: 'POST' });
}

export async function getNotificationsApi(): Promise<{ success: boolean; data: NotificationItem[] }> {
  return fetchClient(ENDPOINTS.NOTIFICATIONS, {}, 2500);
}

export async function resetBackendApi(): Promise<{ success: boolean }> {
  return fetchClient(ENDPOINTS.ADMIN_RESET, { method: 'POST' });
}
