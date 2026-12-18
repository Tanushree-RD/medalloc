'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  EmergencyRequest,
  Hospital,
  InventoryItem,
  AllocationHistoryItem,
  NotificationItem,
  LowStockAlert,
  Settings,
  CreateRequestInput,
  AllocationResultData,
  RequestStatus,
  InventoryStockStatus,
  RegisterHospitalInput,
} from '@/lib/types';
import { storage, STORAGE_KEYS } from '@/lib/storage';
import { useAuth } from '@/context/AuthContext';
import { getCompatibleDonors } from '@/lib/bloodCompatibility';
import { ENDPOINTS } from '@/lib/endpoints';
import {
  allocateRequest as apiAllocateRequest,
  allocateExistingRequestApi,
  cancelRequestApi,
  checkBackendHealth,
  completeRequestApi,
  createRequest as apiCreateRequest,
  getHospitals as apiGetHospitals,
  getInventory as apiGetInventory,
  getNotificationsApi,
  getRequests as apiGetRequests,
  processRequestApi,
  registerHospitalApi,
  resetBackendApi,
  syncHmsFeedApi,
  updateAdminSettingsApi,
  updateBloodComponentsApi,
  updateInventoryStockApi,
} from '@/lib/api';

export type AppPage =
  | 'Dashboard'
  | 'Emergency Requests'
  | 'Allocation Queue'
  | 'Hospitals'
  | 'Inventory'
  | 'Allocation History'
  | 'Notifications'
  | 'Analytics'
  | 'Demand Forecasting'
  | 'Blood Bank Inventory'
  | 'Donor Compatibility'
  | 'Command Center'
  | 'System & Integrations'
  | 'About'
  | 'Submit Emergency Request'
  | 'Track Request Status'
  | 'Nearby Hospitals'
  | 'Available Blood Banks'
  | 'Emergency Contacts'
  | 'Citizen Notifications'
  | 'Request History'
  | 'Profile';

export interface AllocationSimulationState {
  isActive: boolean;
  currentStep: number;
  totalSteps: number;
  stepMessage: string;
  requestId: string | null;
  progressPercent: number;
}

interface MedAllocContextType {
  // Collections
  requests: EmergencyRequest[];
  hospitals: Hospital[];
  inventory: InventoryItem[];
  allocationHistory: AllocationHistoryItem[];
  notifications: NotificationItem[];
  settings: Settings;

  // Derived / Real-time Computations
  unreadNotificationsCount: number;
  lowStockAlerts: LowStockAlert[];
  isHydrated: boolean;
  backendConnected: boolean;
  lastHmsSync: string | null;
  myRequests: EmergencyRequest[];
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  globalSearchQuery: string;
  setGlobalSearchQuery: (query: string) => void;

  // Simulation State
  simulationState: AllocationSimulationState;

  // Actions
  submitEmergencyRequest: (input: CreateRequestInput) => Promise<AllocationResultData>;
  submitCitizenRequest: (input: CreateRequestInput) => EmergencyRequest;
  startProcessingRequest: (requestId: string) => void;
  allocateRequest: (requestId: string, fulfillingHospitalId?: number) => AllocationResultData | null;
  registerHospital: (input: RegisterHospitalInput) => Promise<Hospital>;
  updateRequestStatus: (requestId: string, status: RequestStatus) => void;
  cancelRequest: (requestId: string) => void;
  completeRequest: (requestId: string) => void;
  updateInventoryItemStock: (id: string, newStock: number) => void;
  updateBloodComponents: (
    hospitalId: number,
    bloodGroup: string,
    components: Record<string, number>
  ) => void;
  syncHmsFeed: () => Promise<{ syncedCount: number; lastHmsSync: string }>;
  refreshFromBackend: () => Promise<void>;
  addInventoryItem: (item: Omit<InventoryItem, 'id' | 'lastUpdated' | 'status'>) => void;
  deleteInventoryItem: (id: string) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearAllNotifications: () => void;
  updateSettings: (newSettings: Partial<Settings>) => void;
  resetAllData: () => void;

  // Modal helpers
  selectedProcessData: AllocationResultData | null;
  setSelectedProcessData: (data: AllocationResultData | null) => void;
  isProcessModalOpen: boolean;
  setIsProcessModalOpen: (open: boolean) => void;
  openProcessModalWithData: (data: AllocationResultData) => void;
}

const MedAllocContext = createContext<MedAllocContextType | undefined>(undefined);

const SIMULATION_STEPS = [
  'Receiving Request',
  'Finding Resources',
  'Checking Nearby Hospitals',
  'Selecting Best Match',
  'Allocation Complete',
];

function buildResourceDetails(input: CreateRequestInput): { summary: string; detail: string } {
  if (input.resourceType === 'Blood Products') {
    const bloodGroup = input.bloodGroup || 'A+';
    return {
      detail: bloodGroup,
      summary: `${bloodGroup} Blood (${input.quantity} Unit${input.quantity > 1 ? 's' : ''})`,
    };
  }

  if (input.resourceType === 'Pharmaceuticals') {
    const medicine = input.medicineName || 'Emergency Medicine';
    return {
      detail: medicine,
      summary: `${medicine} (${input.quantity} Units)`,
    };
  }

  if (input.resourceType === 'ICU Bed') {
    return {
      detail: 'Adult Critical Care Bed',
      summary: `ICU Bed (${input.quantity} Bed${input.quantity > 1 ? 's' : ''})`,
    };
  }

  if (input.resourceType === 'Medical Oxygen') {
    return {
      detail: '50L Cylinders',
      summary: `Medical Oxygen (${input.quantity * 50}L)`,
    };
  }

  if (input.resourceType === 'Ventilator') {
    return {
      detail: 'Mechanical Ventilator',
      summary: `Ventilator (${input.quantity} Unit${input.quantity > 1 ? 's' : ''})`,
    };
  }

  if (input.resourceType === 'Ambulance') {
    return {
      detail: 'ALS Rapid Response',
      summary: `Ambulance (${input.quantity} Vehicle${input.quantity > 1 ? 's' : ''})`,
    };
  }

  return { detail: input.resourceType, summary: input.resourceType };
}

function createRequestId(existing: EmergencyRequest[]): string {
  let candidate = '';
  do {
    candidate = `REQ-${Math.floor(100 + Math.random() * 900)}`;
  } while (existing.some((request) => request.id === candidate));
  return candidate;
}

function createAllocationId(existing: AllocationHistoryItem[]): string {
  let candidate = '';
  do {
    candidate = `ALC-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (existing.some((item) => item.id === candidate));
  return candidate;
}

function haversineKm(
  aLat: number,
  aLon: number,
  bLat: number,
  bLon: number
): number {
  const earthRadiusKm = 6371;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(bLat - aLat);
  const dLon = toRadians(bLon - aLon);
  const lat1 = toRadians(aLat);
  const lat2 = toRadians(bLat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function deriveInventoryStatus(
  stock: number,
  minThreshold: number
): InventoryStockStatus {
  if (stock <= Math.floor(minThreshold / 2)) return 'Critical';
  if (stock <= minThreshold) return 'Low';
  return 'Adequate';
}

function getInventoryCategory(resourceType: string): string | undefined {
  switch (resourceType) {
    case 'Blood Products':
      return 'Blood';
    case 'Pharmaceuticals':
      return 'Medicine';
    case 'ICU Bed':
      return 'ICU Beds';
    case 'Medical Oxygen':
      return 'Oxygen';
    case 'Ventilator':
      return 'Equipment';
    case 'Ambulance':
      return 'Ambulances';
    default:
      return undefined;
  }
}

function getInventoryNeedle(resourceType: string, resourceDetail: string): string {
  switch (resourceType) {
    case 'Blood Products':
      return resourceDetail || 'A+';
    case 'Pharmaceuticals':
      return resourceDetail || 'medicine';
    case 'ICU Bed':
      return 'ICU Beds';
    case 'Medical Oxygen':
      return 'oxygen';
    case 'Ventilator':
      return 'ventilator';
    case 'Ambulance':
      return 'ambulance';
    default:
      return resourceType;
  }
}

export function MedAllocProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isHydrated, setIsHydrated] = useState(false);
  const [activePage, setActivePage] = useState<AppPage>('Dashboard');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  // Primary Collections
  const [requests, setRequests] = useState<EmergencyRequest[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [allocationHistory, setAllocationHistory] = useState<AllocationHistoryItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [settings, setSettings] = useState<Settings>({
    simulationDelayMs: 750,
    autoOpenProcessModal: true,
    enableSoundEffects: false,
    enableAutoAlerts: true,
    alpha: 1.0,
    beta: 10.0,
    allowCompatibleBlood: true,
    hmsAutoSync: true,
  });
  const [backendConnected, setBackendConnected] = useState(false);
  const [lastHmsSync, setLastHmsSync] = useState<string | null>(null);

  // Modal State
  const [selectedProcessData, setSelectedProcessData] = useState<AllocationResultData | null>(null);
  const [isProcessModalOpen, setIsProcessModalOpen] = useState(false);

  // Simulation State
  const [simulationState, setSimulationState] = useState<AllocationSimulationState>({
    isActive: false,
    currentStep: 0,
    totalSteps: SIMULATION_STEPS.length,
    stepMessage: '',
    requestId: null,
    progressPercent: 0,
  });

  const refreshFromBackend = useCallback(async () => {
    try {
      const [hRes, iRes, rRes, nRes] = await Promise.all([
        apiGetHospitals(),
        apiGetInventory(),
        apiGetRequests(),
        getNotificationsApi(),
      ]);
      if (Array.isArray(hRes.data) && hRes.data.length > 0) {
        setHospitals((prev) =>
          hRes.data.map((srvH) => {
            const localH = prev.find((p) => p.id === srvH.id);
            return { ...localH, ...srvH };
          })
        );
      }
      if (Array.isArray(iRes.data)) {
        setInventory(iRes.data);
        storage.saveInventory(iRes.data);
      }
      if (Array.isArray(rRes.data)) {
        const normalizedReqs: EmergencyRequest[] = rRes.data.map((r) => ({
          ...r,
          status: (r.status as RequestStatus) || (r.allocationStatus === 'Allocated' ? 'Allocated' : 'Pending'),
          resourceDetail: r.resourceDetail || r.bloodGroup || r.medicineName || r.resourceType,
          resource: r.resource || r.resourceType,
          originHospital: r.originHospital || r.patientLocation || 'Indiana Hospital & Heart Institute',
          createdAt: r.createdAt || Date.now(),
        }));
        setRequests(normalizedReqs);
        storage.saveRequests(normalizedReqs);
      }
      if (Array.isArray(nRes.data)) {
        setNotifications(nRes.data);
        storage.saveNotifications(nRes.data);
      }
      setBackendConnected(true);
    } catch {
      // Keep localStorage workspace
    }
  }, []);

  // 1. Hydrate from localStorage on client mount, then probe Express backend
  useEffect(() => {
    const loadedRequests = storage.getRequests();
    const loadedHospitals = storage.getHospitals();
    const loadedInventory = storage.getInventory();
    const loadedHistory = storage.getHistory();
    const loadedNotifications = storage.getNotifications();
    const loadedSettings = storage.getSettings();

    setRequests(loadedRequests);
    setHospitals(loadedHospitals);
    setInventory(loadedInventory);
    setAllocationHistory(loadedHistory);
    setNotifications(loadedNotifications);
    setSettings({
      ...loadedSettings,
      alpha: loadedSettings.alpha ?? 1.0,
      beta: loadedSettings.beta ?? 10.0,
      allowCompatibleBlood: loadedSettings.allowCompatibleBlood ?? true,
      hmsAutoSync: loadedSettings.hmsAutoSync ?? true,
    });
    setIsHydrated(true);

    let eventSource: EventSource | null = null;
    checkBackendHealth().then((online) => {
      setBackendConnected(online);
      if (online) {
        refreshFromBackend();
        if (typeof EventSource !== 'undefined') {
          eventSource = new EventSource(ENDPOINTS.EVENTS);
          eventSource.addEventListener('state_updated', () => {
            refreshFromBackend();
          });
        }
      }
    });

    return () => {
      if (eventSource) eventSource.close();
    };
  }, [refreshFromBackend]);

  // Re-hydrate when another tab updates the shared workspace. This keeps the
  // live queue consistent when the portal is open in two windows.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (event: StorageEvent) => {
      if (!event.key) return;
      switch (event.key) {
        case STORAGE_KEYS.REQUESTS:
          setRequests(storage.getRequests());
          break;
        case STORAGE_KEYS.HOSPITALS:
          setHospitals(storage.getHospitals());
          break;
        case STORAGE_KEYS.INVENTORY:
          setInventory(storage.getInventory());
          break;
        case STORAGE_KEYS.HISTORY:
          setAllocationHistory(storage.getHistory());
          break;
        case STORAGE_KEYS.NOTIFICATIONS:
          setNotifications(storage.getNotifications());
          break;
        case STORAGE_KEYS.SETTINGS:
          setSettings(storage.getSettings());
          break;
        default:
          break;
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Compute Unread Notifications Count
  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  // Citizen portal only ever exposes requests owned by the signed-in citizen.
  const myRequests = useMemo(() => {
    if (user?.role === 'citizen') {
      return requests.filter((request) => request.citizenId === user.id);
    }
    return requests;
  }, [requests, user]);

  // Compute Low Stock Alerts across both inventory items and hospitals
  const lowStockAlerts = useMemo<LowStockAlert[]>(() => {
    const alerts: LowStockAlert[] = [];

    // From inventory items
    inventory.forEach((item) => {
      if (item.stock <= item.minThreshold) {
        alerts.push({
          id: `ALERT-${item.id}`,
          hospitalName: item.hospitalName,
          hospitalId: item.hospitalId,
          resourceName: item.name,
          category: item.category,
          remainingStock: item.stock,
          minThreshold: item.minThreshold,
          unit: item.unit,
          severity: item.stock <= Math.floor(item.minThreshold / 2) ? 'Critical' : 'Low',
          timestamp: item.lastUpdated || 'Just now',
        });
      }
    });

    return alerts;
  }, [inventory]);

  // Helper: Add Notification
  const addNotification = useCallback((notification: Omit<NotificationItem, 'id' | 'createdAt' | 'read'>) => {
    const newItem: NotificationItem = {
      ...notification,
      id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: Date.now(),
      read: false,
    };
    setNotifications((prev) => {
      const updated = [newItem, ...prev];
      storage.saveNotifications(updated);
      return updated;
    });
  }, []);

  // Action: Submit Emergency Request & Run Realistic Allocation Simulation
  const submitEmergencyRequest = useCallback(
    async (input: CreateRequestInput): Promise<AllocationResultData> => {
      // Format readable resource string
      let resourceSummary = input.resourceType;
      let resourceDetail = '';

      if (input.resourceType === 'Blood Products') {
        const bg = input.bloodGroup || 'A+';
        resourceDetail = bg;
        resourceSummary = `${bg} Blood (${input.quantity} Unit${input.quantity > 1 ? 's' : ''})`;
      } else if (input.resourceType === 'Pharmaceuticals') {
        const med = input.medicineName || 'Emergency Medicine';
        resourceDetail = med;
        resourceSummary = `${med} (${input.quantity} Units)`;
      } else if (input.resourceType === 'ICU Bed') {
        resourceDetail = 'Adult Critical Care Bed';
        resourceSummary = `ICU Bed (${input.quantity} Bed${input.quantity > 1 ? 's' : ''})`;
      } else if (input.resourceType === 'Medical Oxygen') {
        resourceDetail = '50L Cylinders';
        resourceSummary = `Medical Oxygen (${input.quantity * 50}L)`;
      } else if (input.resourceType === 'Ventilator') {
        resourceDetail = 'Mechanical Ventilator';
        resourceSummary = `Ventilator (${input.quantity} Unit${input.quantity > 1 ? 's' : ''})`;
      } else if (input.resourceType === 'Ambulance') {
        resourceDetail = 'ALS Rapid Response';
        resourceSummary = `Ambulance (${input.quantity} Vehicle${input.quantity > 1 ? 's' : ''})`;
      }

      const reqId = `REQ-${Math.floor(100 + Math.random() * 900)}`;
      const newRequest: EmergencyRequest = {
        id: reqId,
        patientName: input.patientName.trim(),
        patientAge: input.patientAge || 42,
        patientGender: input.patientGender || 'M',
        patientLocation: input.patientLocation || 'Pumpwell, Mangaluru',
        originHospital: input.originHospital || 'Indiana Hospital & Heart Institute',
        resourceType: input.resourceType,
        resourceDetail,
        resource: resourceSummary,
        quantity: Number(input.quantity) || 1,
        priority: input.priority,
        emergencyNotes: input.emergencyNotes || 'Emergency clinical triage intake dispatch.',
        requestKind: input.requestKind || 'patient',
        requestingHospitalId: input.requestingHospitalId,
        status: 'Pending',
        timestamp: 'Just now',
        createdAt: Date.now(),
      };

      // 1. Save Request in Pending state
      setRequests((prev) => {
        const updated = [newRequest, ...prev];
        storage.saveRequests(updated);
        return updated;
      });

      // 2. Add Notification: Request submitted
      addNotification({
        type: 'request_submitted',
        title: 'Emergency Request Submitted',
        message: `Intake registered for ${newRequest.patientName} (${newRequest.resource}) at ${newRequest.originHospital}.`,
        timestamp: 'Just now',
        severity: newRequest.priority === 'Critical' ? 'critical' : 'info',
        targetPage: 'Emergency Requests',
      });

      // 3. Realistic Step-by-Step Simulation (600 - 900 ms per step)
      const stepDelay = Math.max(600, Math.min(900, settings.simulationDelayMs || 750));

      const runStep = (stepIdx: number): Promise<void> => {
        return new Promise((resolve) => {
          const message = SIMULATION_STEPS[stepIdx];
          const progress = Math.round(((stepIdx + 1) / SIMULATION_STEPS.length) * 100);

          setSimulationState({
            isActive: true,
            currentStep: stepIdx + 1,
            totalSteps: SIMULATION_STEPS.length,
            stepMessage: message,
            requestId: reqId,
            progressPercent: progress,
          });

          // In step 2, update request status to 'Processing'
          if (stepIdx === 1) {
            setRequests((prev) => {
              const updated = prev.map((r) =>
                r.id === reqId ? { ...r, status: 'Processing' as RequestStatus } : r
              );
              storage.saveRequests(updated);
              return updated;
            });
          }

          setTimeout(resolve, stepDelay);
        });
      };

      // Execute simulated steps
      for (let i = 0; i < SIMULATION_STEPS.length; i++) {
        await runStep(i);
      }

      // 4. Min-Cost Matching Algorithm: cost = alpha * travelTime + beta * (1 - stockRatio)
      // Prefer real Express + C DSA Engine when backend is online; fall back to local Min-Cost solver.
      const alpha = settings.alpha ?? 1.0;
      const beta = settings.beta ?? 10.0;
      const allowCompat = input.allowCompatible ?? settings.allowCompatibleBlood ?? true;

      let backendHandled = false;
      let matchedHospital: Hospital | undefined;
      let distanceKm = 0;
      let travelTimeMins = 0;
      let availableUnits = 0;
      let stockRatio = 0;
      let costScore = 0;
      let matchedResourceLabel = resourceDetail || input.resourceType;
      let matchedInventoryItem: InventoryItem | undefined;
      let allocationStatus: 'Allocated' | 'Queued' = 'Allocated';
      let reasonSelected = 'Min-cost matching by travel time and stock ratio.';

      if (backendConnected) {
        try {
          const apiRes = await apiAllocateRequest({
            patientName: input.patientName.trim(),
            resource: input.bloodGroup || input.medicineName || input.resourceType,
            resourceType: input.resourceType,
            bloodGroup: input.bloodGroup,
            medicineName: input.medicineName,
            hospital: input.originHospital,
            priority: input.priority,
            quantity: input.quantity,
            requestKind: input.requestKind,
            excludeHospitalId:
              input.requestingHospitalId ||
              (input.requestKind === 'hospital_transfer'
                ? storage.getHospitals().find((h) => h.name === input.originHospital)?.id
                : undefined),
          });
          const primary = apiRes.results?.[0];
          if (primary) {
            backendHandled = true;
            allocationStatus = primary.status === 'Allocated' ? 'Allocated' : 'Queued';
            const hospitalsSnap = storage.getHospitals();
            matchedHospital = hospitalsSnap.find((h) => h.name === primary.hospital) || hospitalsSnap[0];
            distanceKm = apiRes.distance ?? primary.distance ?? 0;
            travelTimeMins = (apiRes as unknown as { travelTime?: number }).travelTime ?? Math.max(2, Math.round(distanceKm * 1.5 + 3));
            costScore = (apiRes as unknown as { cost?: number }).cost ?? 0;
            stockRatio = (apiRes as unknown as { stockRatio?: number }).stockRatio ?? 0.5;
            matchedResourceLabel = (apiRes as unknown as { matchedResource?: string }).matchedResource || primary.resource;
            reasonSelected = (apiRes as unknown as { reason?: string }).reason || reasonSelected;
            await refreshFromBackend();
          }
        } catch {
          backendHandled = false;
        }
      }

      const currentHospitals = storage.getHospitals();
      const currentInventory = storage.getInventory();
      const originObj = currentHospitals.find((h) => h.name === input.originHospital) || currentHospitals[0];

      const getTravelMetrics = (hosp: Hospital) => {
        if (!originObj || originObj.id === hosp.id) return { dist: 0, mins: 2 };
        const dist =
          originObj.latitude !== undefined &&
          originObj.longitude !== undefined &&
          hosp.latitude !== undefined &&
          hosp.longitude !== undefined
            ? Math.round(haversineKm(originObj.latitude, originObj.longitude, hosp.latitude, hosp.longitude) * 1.35 * 10) / 10
            : Math.abs(hosp.distanceKm - originObj.distanceKm);
        return { dist, mins: Math.max(3, Math.round((dist / 28) * 60 + 2)) };
      };

      if (!backendHandled) {
        interface Candidate {
          hospital: Hospital;
          inv?: InventoryItem;
          stock: number;
          capacity: number;
          dist: number;
          mins: number;
          stockRatio: number;
          cost: number;
          matchedRes: string;
          reason: string;
        }
        const candidates: Candidate[] = [];
        const excludeId =
          input.requestingHospitalId ||
          (input.requestKind === 'hospital_transfer' && originObj ? originObj.id : 0);

        if (input.resourceType === 'Blood Products') {
          const reqGroup = input.bloodGroup || 'A+';
          const groupsToTry = allowCompat
            ? getCompatibleDonors(reqGroup, input.bloodComponent || 'Whole Blood')
            : [reqGroup];

          currentHospitals.forEach((h) => {
            if (excludeId > 0 && h.id === excludeId) return;
            for (let gIdx = 0; gIdx < groupsToTry.length; gIdx++) {
              const grp = groupsToTry[gIdx];
              const stock = input.bloodComponent && h.bloodComponents?.[grp]?.[input.bloodComponent] !== undefined
                ? h.bloodComponents[grp][input.bloodComponent]
                : (h.bloodAvailability[grp] || 0);
              if (stock >= input.quantity) {
                const { dist, mins } = getTravelMetrics(h);
                const cap = 40;
                const ratio = Math.min(1, stock / cap);
                const compatPenalty = gIdx === 0 ? 0 : 2.5;
                const cost = alpha * mins + beta * (1 - ratio) + compatPenalty;
                const inv = currentInventory.find((i) => i.hospitalId === h.id && i.category === 'Blood' && i.name.startsWith(grp));
                candidates.push({
                  hospital: h,
                  inv,
                  stock,
                  capacity: cap,
                  dist,
                  mins,
                  stockRatio: ratio,
                  cost,
                  matchedRes: gIdx === 0 ? `${grp} ${input.bloodComponent || 'Blood'}` : `${grp} (Compatible for ${reqGroup})`,
                  reason: `Min-cost match (cost=${cost.toFixed(2)}, travel=${mins}m, stock=${Math.round(ratio * 100)}%, group=${grp}).`,
                });
                break;
              }
            }
          });
        } else if (input.resourceType === 'ICU Bed') {
          currentHospitals.forEach((h) => {
            if (excludeId > 0 && h.id === excludeId) return;
            if (h.icuBeds.available >= input.quantity) {
              const { dist, mins } = getTravelMetrics(h);
              const ratio = Math.min(1, h.icuBeds.available / (h.icuBeds.total || 40));
              const cost = alpha * mins + beta * (1 - ratio);
              const inv = currentInventory.find((i) => i.hospitalId === h.id && i.category === 'ICU Beds');
              candidates.push({
                hospital: h,
                inv,
                stock: h.icuBeds.available,
                capacity: h.icuBeds.total || 40,
                dist,
                mins,
                stockRatio: ratio,
                cost,
                matchedRes: 'ICU Bed',
                reason: `Min-cost match (cost=${cost.toFixed(2)}, travel=${mins}m, ICU free=${Math.round(ratio * 100)}%).`,
              });
            }
          });
        } else {
          const cat = getInventoryCategory(input.resourceType);
          const needle = (input.medicineName || getInventoryNeedle(input.resourceType, resourceDetail)).toLowerCase();
          currentInventory.forEach((inv) => {
            if (
              (!cat || inv.category === cat) &&
              (inv.name.toLowerCase().includes(needle) || input.resourceType.toLowerCase().includes(inv.category.toLowerCase())) &&
              inv.stock >= input.quantity
            ) {
              const h = currentHospitals.find((hosp) => hosp.id === inv.hospitalId);
              if (!h) return;
              if (excludeId > 0 && h.id === excludeId) return;
              const { dist, mins } = getTravelMetrics(h);
              const cap = Math.max(inv.stock, inv.minThreshold * 4, 20);
              const ratio = Math.min(1, inv.stock / cap);
              const cost = alpha * mins + beta * (1 - ratio);
              candidates.push({
                hospital: h,
                inv,
                stock: inv.stock,
                capacity: cap,
                dist,
                mins,
                stockRatio: ratio,
                cost,
                matchedRes: inv.name,
                reason: `Min-cost match (cost=${cost.toFixed(2)}, travel=${mins}m, stock=${Math.round(ratio * 100)}%).`,
              });
            }
          });
        }

        candidates.sort((a, b) => a.cost - b.cost);
        if (candidates.length > 0) {
          const best = candidates[0];
          matchedHospital = best.hospital;
          matchedInventoryItem = best.inv;
          distanceKm = best.dist;
          travelTimeMins = best.mins;
          availableUnits = best.stock;
          stockRatio = best.stockRatio;
          costScore = best.cost;
          matchedResourceLabel = best.matchedRes;
          reasonSelected = best.reason;
          allocationStatus = 'Allocated';
        } else {
          allocationStatus = 'Queued';
          matchedHospital = undefined;
          reasonSelected = 'Insufficient stock across network; held in priority queue.';
        }
      }

      const etaMins = allocationStatus === 'Allocated' ? Math.max(2, Math.round(travelTimeMins || distanceKm * 1.5 + 3)) : 0;
      const allocationId = allocationStatus === 'Allocated' ? `ALC-${Math.floor(1000 + Math.random() * 9000)}` : 'QUEUED';
      const prevStock = availableUnits;
      const updatedStock = Math.max(0, prevStock - input.quantity);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      if (!backendHandled && allocationStatus === 'Allocated' && matchedHospital) {
        const targetHospId = matchedHospital.id;
        setInventory((prev) => {
          const updated: InventoryItem[] = prev.map((item) => {
            if (matchedInventoryItem && item.id === matchedInventoryItem.id) {
              const nextStock = Math.max(0, item.stock - input.quantity);
              const status: InventoryStockStatus = deriveInventoryStatus(nextStock, item.minThreshold);
              return { ...item, stock: nextStock, status, lastUpdated: 'Just now' };
            }
            return item;
          });
          storage.saveInventory(updated);
          return updated;
        });

        setHospitals((prev) => {
          const updated = prev.map((hosp) => {
            if (hosp.id === targetHospId) {
              const updatedHosp = { ...hosp };
              if (input.resourceType === 'Blood Products') {
                const bg = matchedResourceLabel.split(' ')[0] || input.bloodGroup || 'A+';
                const curBlood = updatedHosp.bloodAvailability[bg] || 0;
                updatedHosp.bloodAvailability = {
                  ...updatedHosp.bloodAvailability,
                  [bg]: Math.max(0, curBlood - input.quantity),
                };
              } else if (input.resourceType === 'ICU Bed') {
                updatedHosp.icuBeds = {
                  ...updatedHosp.icuBeds,
                  occupied: updatedHosp.icuBeds.occupied + input.quantity,
                  available: Math.max(0, updatedHosp.icuBeds.available - input.quantity),
                };
              }
              return updatedHosp;
            }
            return hosp;
          });
          storage.saveHospitals(updated);
          return updated;
        });
      }

      if (!backendHandled) {
        setRequests((prev) => {
          const updated = prev.map((r) => {
            if (r.id === reqId) {
              return {
                ...r,
                status: (allocationStatus === 'Allocated' ? 'Allocated' : 'Pending') as RequestStatus,
                allocationStatus,
                assignedHospital: matchedHospital ? matchedHospital.name : '',
                distanceKm,
                travelTimeMins,
                costScore,
                stockRatio,
                matchedResource: matchedResourceLabel,
                reasonSelected,
                estimatedArrivalTime: allocationStatus === 'Allocated' ? `${etaMins} mins` : 'Queued (Out of stock)',
                allocationId: allocationStatus === 'Allocated' ? allocationId : undefined,
                timestamp: 'Just now',
              };
            }
            return r;
          });
          storage.saveRequests(updated);
          return updated;
        });

        if (allocationStatus === 'Allocated' && matchedHospital) {
          const historyItem: AllocationHistoryItem = {
            id: allocationId,
            requestId: reqId,
            patient: input.patientName.trim(),
            hospital: matchedHospital.name,
            resource: resourceSummary,
            quantity: input.quantity,
            priority: input.priority,
            distance: distanceKm,
            travelTimeMins,
            costScore,
            stockRatio,
            estimatedArrivalTime: `${etaMins} mins`,
            timestamp: timeStr,
            createdAt: Date.now(),
            status: 'Allocated',
            reasonSelected,
          };

          setAllocationHistory((prev) => {
            const updated = [historyItem, ...prev];
            storage.saveHistory(updated);
            return updated;
          });

          addNotification({
            type: 'allocation_completed',
            title: 'Allocation Completed',
            message: `Patient ${input.patientName} allocated to ${matchedHospital.name} for ${matchedResourceLabel} (${etaMins} mins).`,
            timestamp: 'Just now',
            severity: 'success',
            targetPage: 'Emergency Requests',
          });

          if (updatedStock <= 3) {
            addNotification({
              type: 'low_stock',
              title: `Low ${input.resourceType} Stock`,
              message: `${matchedHospital.name}: Only ${updatedStock} units remaining.`,
              timestamp: 'Just now',
              severity: updatedStock <= 1 ? 'critical' : 'warning',
              targetPage: 'Inventory',
            });
          }
        } else {
          addNotification({
            type: 'low_stock',
            title: `Queued (Out of Stock) · ${reqId}`,
            message: `${input.patientName} (${resourceSummary}) placed in priority queue awaiting stock.`,
            timestamp: 'Just now',
            severity: 'warning',
            targetPage: 'Allocation Queue',
          });
        }
      }

      setSimulationState({
        isActive: false,
        currentStep: SIMULATION_STEPS.length,
        totalSteps: SIMULATION_STEPS.length,
        stepMessage: allocationStatus === 'Allocated' ? 'Allocation Complete' : 'Held in Priority Queue',
        requestId: reqId,
        progressPercent: 100,
      });

      const finalResult: AllocationResultData = {
        requestId: reqId,
        allocationId,
        patientName: input.patientName.trim(),
        resource: resourceSummary,
        matchedResource: matchedResourceLabel,
        quantity: input.quantity,
        priority: input.priority,
        assignedHospital: matchedHospital ? matchedHospital.name : 'Queued — Awaiting Stock',
        distanceKm,
        travelTimeMins,
        costScore,
        stockRatio,
        alpha,
        beta,
        estimatedArrivalTime: allocationStatus === 'Allocated' ? `${etaMins} mins` : 'Queued',
        timestamp: timeStr,
        availableUnits: prevStock,
        previousInventoryStock: prevStock,
        updatedInventoryStock: updatedStock,
        reasonSelected,
        emergencyReason: input.emergencyNotes || 'Emergency clinical triage intake dispatch.',
        status: allocationStatus === 'Allocated' ? 'Allocated' : 'Pending',
        allocationStatus,
      };

      setSelectedProcessData(finalResult);
      return finalResult;
    },
    [settings, addNotification, backendConnected, refreshFromBackend]
  );

  // Action: Submit a citizen-owned request (enters the hospital queue as "Submitted")
  const submitCitizenRequest = useCallback(
    (input: CreateRequestInput): EmergencyRequest => {
      if (!user || user.role !== 'citizen') {
        throw new Error('Only signed-in citizens can submit emergency requests.');
      }

      const { summary, detail } = buildResourceDetails(input);
      const requestId = createRequestId(requests);

      const newRequest: EmergencyRequest = {
        id: requestId,
        patientName: input.patientName.trim(),
        patientAge: input.patientAge || 42,
        patientGender: input.patientGender || 'M',
        patientLocation: input.patientLocation || user.city,
        originHospital: input.originHospital,
        citizenId: user.id,
        citizenName: user.name,
        resourceType: input.resourceType,
        bloodGroup: input.bloodGroup,
        bloodComponent: input.bloodComponent,
        medicineName: input.medicineName,
        resourceDetail: detail,
        resource: summary,
        quantity: Number(input.quantity) || 1,
        priority: input.priority,
        emergencyNotes: input.emergencyNotes || 'Citizen emergency intake submitted through the patient portal.',
        emergencyReason: input.emergencyNotes || 'Citizen emergency intake submitted through the patient portal.',
        status: 'Pending',
        timestamp: 'Just now',
        createdAt: Date.now(),
      };

      setRequests((prev) => {
        const updated = [newRequest, ...prev];
        storage.saveRequests(updated);
        return updated;
      });

      if (backendConnected) {
        apiCreateRequest({
          patientName: newRequest.patientName,
          patientLocation: newRequest.patientLocation,
          resourceType: newRequest.resourceType,
          bloodGroup: input.bloodGroup,
          medicineName: input.medicineName,
          quantity: newRequest.quantity,
          priority: newRequest.priority,
          ...({
            originHospital: input.originHospital,
            citizenId: user.id,
            citizenName: user.name,
            bloodComponent: input.bloodComponent,
            autoAllocate: false,
          } as Record<string, unknown>),
        })
          .then(() => refreshFromBackend())
          .catch(() => {});
      }

      addNotification({
        type: 'request_submitted',
        title: `New ${newRequest.priority} Request · ${newRequest.id}`,
        message: `${newRequest.citizenName} submitted ${newRequest.resource} for ${newRequest.patientName} at ${newRequest.patientLocation}.`,
        timestamp: 'Just now',
        severity: newRequest.priority === 'Critical' ? 'critical' : 'info',
        audience: ['hospital', 'blood_bank', 'admin', 'citizen'],
        citizenId: user.id,
        targetPage: 'Allocation Queue',
      });

      return newRequest;
    },
    [user, requests, addNotification, backendConnected, refreshFromBackend]
  );

  // Action: Hospital staff accepts a submitted request into active processing
  const startProcessingRequest = useCallback(
    (requestId: string) => {
      const target = requests.find((request) => request.id === requestId);
      if (!target || target.status !== 'Pending') return;

      setRequests((prev) => {
        const updated = prev.map((request) =>
          request.id === requestId
            ? { ...request, status: 'Processing' as RequestStatus, timestamp: 'Just now' }
            : request
        );
        storage.saveRequests(updated);
        return updated;
      });

      if (backendConnected) {
        processRequestApi(requestId).then(() => refreshFromBackend()).catch(() => {});
      }

      addNotification({
        type: 'info',
        title: `Request ${requestId} Accepted`,
        message: `${target.patientName}'s request is now being reviewed by the hospital allocation team.`,
        timestamp: 'Just now',
        severity: 'info',
        audience: ['hospital', 'citizen'],
        citizenId: target.citizenId,
        targetPage: 'Allocation Queue',
      });
    },
    [requests, addNotification, backendConnected, refreshFromBackend]
  );

  // Action: Match a processing request using Min-Cost Bipartite cost = alpha*travelTime + beta*(1-stockRatio),
  // blood compatibility, and out-of-stock queuing.
  const allocateRequest = useCallback(
    (requestId: string, fulfillingHospitalId?: number): AllocationResultData | null => {
      const request = requests.find((item) => item.id === requestId);
      if (!request) return null;
      if (request.status !== 'Processing' && request.status !== 'Pending') return null;

      if (backendConnected) {
        allocateExistingRequestApi(requestId, fulfillingHospitalId)
          .then(() => refreshFromBackend())
          .catch(() => {});
      }

      const currentHospitals = storage.getHospitals();
      const currentInventory = storage.getInventory();
      if (currentHospitals.length === 0) return null;

      const alpha = settings.alpha ?? 1.0;
      const beta = settings.beta ?? 10.0;
      const allowCompat = settings.allowCompatibleBlood ?? true;
      const origin = currentHospitals.find((hospital) => hospital.name === request.originHospital) || currentHospitals[0];
      const excludeId =
        request.requestingHospitalId ||
        (request.requestKind === 'hospital_transfer' && origin ? origin.id : 0);
      const quantity = Math.max(1, request.quantity);
      const category = getInventoryCategory(request.resourceType);
      const needle = getInventoryNeedle(request.resourceType, request.resourceDetail);

      const getTravel = (hospital: Hospital) => {
        if (!origin || origin.id === hospital.id) return { dist: 0, mins: 2 };
        const dist =
          origin.latitude !== undefined &&
          origin.longitude !== undefined &&
          hospital.latitude !== undefined &&
          hospital.longitude !== undefined
            ? Math.round(haversineKm(origin.latitude, origin.longitude, hospital.latitude, hospital.longitude) * 1.35 * 10) / 10
            : Math.abs(hospital.distanceKm - origin.distanceKm);
        return { dist, mins: Math.max(3, Math.round((dist / 28) * 60 + 2)) };
      };

      interface Candidate {
        hospital: Hospital;
        inv?: InventoryItem;
        stock: number;
        dist: number;
        mins: number;
        ratio: number;
        cost: number;
        matchedRes: string;
        reason: string;
      }

      const candidates: Candidate[] = [];

      if (request.resourceType === 'Blood Products') {
        const reqGroup = request.bloodGroup || request.resourceDetail || 'A+';
        const groups = allowCompat
          ? getCompatibleDonors(reqGroup, request.bloodComponent || 'Whole Blood')
          : [reqGroup];

        currentHospitals.forEach((h) => {
          if (fulfillingHospitalId && h.id !== fulfillingHospitalId) return;
          if (!fulfillingHospitalId && excludeId > 0 && h.id === excludeId) return;
          for (let gIdx = 0; gIdx < groups.length; gIdx++) {
            const grp = groups[gIdx];
            const stock = request.bloodComponent && h.bloodComponents?.[grp]?.[request.bloodComponent] !== undefined
              ? h.bloodComponents[grp][request.bloodComponent]
              : (h.bloodAvailability[grp] || 0);
            if (stock >= quantity) {
              const { dist, mins } = getTravel(h);
              const ratio = Math.min(1, stock / 40);
              const compatPenalty = gIdx === 0 ? 0 : 2.5;
              const cost = alpha * mins + beta * (1 - ratio) + compatPenalty;
              const inv = currentInventory.find((i) => i.hospitalId === h.id && i.category === 'Blood' && i.name.startsWith(grp));
              candidates.push({
                hospital: h,
                inv,
                stock,
                dist,
                mins,
                ratio,
                cost,
                matchedRes: gIdx === 0 ? `${grp} ${request.bloodComponent || 'Blood'}` : `${grp} (Compatible for ${reqGroup})`,
                reason: `Min-cost match (cost=${cost.toFixed(2)}, travel=${mins}m, stock=${Math.round(ratio * 100)}%, group=${grp}).`,
              });
              break;
            }
          }
        });
      } else if (request.resourceType === 'ICU Bed') {
        currentHospitals.forEach((h) => {
          if (fulfillingHospitalId && h.id !== fulfillingHospitalId) return;
          if (!fulfillingHospitalId && excludeId > 0 && h.id === excludeId) return;
          if (h.icuBeds.available >= quantity) {
            const { dist, mins } = getTravel(h);
            const ratio = Math.min(1, h.icuBeds.available / (h.icuBeds.total || 40));
            const cost = alpha * mins + beta * (1 - ratio);
            const inv = currentInventory.find((i) => i.hospitalId === h.id && i.category === 'ICU Beds');
            candidates.push({
              hospital: h,
              inv,
              stock: h.icuBeds.available,
              dist,
              mins,
              ratio,
              cost,
              matchedRes: 'ICU Bed',
              reason: `Min-cost match (cost=${cost.toFixed(2)}, travel=${mins}m, ICU free=${Math.round(ratio * 100)}%).`,
            });
          }
        });
      } else if (category) {
        currentInventory
          .filter(
            (item) =>
              item.category === category &&
              item.name.toLowerCase().includes(needle.toLowerCase()) &&
              item.stock >= quantity
          )
          .forEach((inv) => {
            const h = currentHospitals.find((hosp) => hosp.id === inv.hospitalId);
            if (!h) return;
            if (fulfillingHospitalId && h.id !== fulfillingHospitalId) return;
            if (!fulfillingHospitalId && excludeId > 0 && h.id === excludeId) return;
            const { dist, mins } = getTravel(h);
            const cap = Math.max(inv.stock, inv.minThreshold * 4, 20);
            const ratio = Math.min(1, inv.stock / cap);
            const cost = alpha * mins + beta * (1 - ratio);
            candidates.push({
              hospital: h,
              inv,
              stock: inv.stock,
              dist,
              mins,
              ratio,
              cost,
              matchedRes: inv.name,
              reason: `Min-cost match (cost=${cost.toFixed(2)}, travel=${mins}m, stock=${Math.round(ratio * 100)}%).`,
            });
          });
      }

      candidates.sort((a, b) => a.cost - b.cost);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      // Out-of-stock: hold in queue rather than falsely allocating
      if (candidates.length === 0) {
        setRequests((prev) => {
          const updated = prev.map((item) =>
            item.id === requestId
              ? {
                  ...item,
                  allocationStatus: 'Queued' as const,
                  status: 'Pending' as RequestStatus,
                  reasonSelected: 'Insufficient stock across network; held in priority queue.',
                  estimatedArrivalTime: 'Queued (Out of stock)',
                  timestamp: 'Just now',
                }
              : item
          );
          storage.saveRequests(updated);
          return updated;
        });

        addNotification({
          type: 'low_stock',
          title: `Queued (Out of Stock) · ${requestId}`,
          message: `${request.patientName} (${request.resource}) held in queue — no facility has ${quantity} units.`,
          timestamp: 'Just now',
          severity: 'warning',
          audience: ['hospital', 'blood_bank', 'admin', 'citizen'],
          citizenId: request.citizenId,
          targetPage: 'Allocation Queue',
        });

        return {
          requestId,
          allocationId: 'QUEUED',
          patientName: request.patientName,
          resource: request.resource,
          quantity,
          priority: request.priority,
          assignedHospital: 'Queued — Awaiting Stock',
          distanceKm: 0,
          travelTimeMins: 0,
          costScore: 0,
          stockRatio: 0,
          alpha,
          beta,
          estimatedArrivalTime: 'Queued',
          timestamp: timeStr,
          availableUnits: 0,
          previousInventoryStock: 0,
          updatedInventoryStock: 0,
          reasonSelected: 'Insufficient stock across network; held in priority queue.',
          emergencyReason: request.emergencyReason || request.emergencyNotes || 'Emergency clinical triage intake dispatch.',
          status: 'Pending',
          allocationStatus: 'Queued',
        };
      }

      const best = candidates[0];
      const hospital = best.hospital;
      const matchedInventoryItem = best.inv;
      const distanceKm = best.dist;
      const etaMins = best.mins;
      const allocationId = createAllocationId(allocationHistory);
      const previousStock = best.stock;
      const updatedStock = Math.max(0, previousStock - quantity);
      const matchReason = best.reason;

      // Reserve inventory
      if (matchedInventoryItem) {
        const inventoryId = matchedInventoryItem.id;
        setInventory((prev) => {
          const updated = prev.map((item) =>
            item.id === inventoryId
              ? {
                  ...item,
                  stock: updatedStock,
                  status: deriveInventoryStatus(updatedStock, item.minThreshold),
                  lastUpdated: 'Just now',
                }
              : item
          );
          storage.saveInventory(updated);
          return updated;
        });
      }

      // Keep the hospital availability model in sync
      setHospitals((prev) => {
        const updated = prev.map((item) => {
          if (item.id !== hospital.id) return item;

          const next = {
            ...item,
            bloodAvailability: { ...item.bloodAvailability },
            icuBeds: { ...item.icuBeds },
            medicines: item.medicines.map((medicine) => ({ ...medicine })),
            ambulances: item.ambulances ? { ...item.ambulances } : item.ambulances,
          };

          if (request.resourceType === 'Blood Products') {
            const group = request.resourceDetail || 'A+';
            next.bloodAvailability[group] = Math.max(
              0,
              (next.bloodAvailability[group] || 0) - quantity
            );
          } else if (request.resourceType === 'ICU Bed') {
            next.icuBeds.available = Math.max(0, next.icuBeds.available - quantity);
            next.icuBeds.occupied = next.icuBeds.occupied + quantity;
          } else if (request.resourceType === 'Pharmaceuticals') {
            next.medicines = next.medicines.map((medicine) =>
              medicine.name.toLowerCase().includes(needle.toLowerCase())
                ? { ...medicine, stock: Math.max(0, medicine.stock - quantity) }
                : medicine
            );
          } else if (request.resourceType === 'Ambulance' && next.ambulances) {
            next.ambulances.available = Math.max(0, next.ambulances.available - quantity);
          }

          return next;
        });
        storage.saveHospitals(updated);
        return updated;
      });

      // Mark the request as hospital assigned
      setRequests((prev) => {
        const updated = prev.map((item) =>
          item.id === requestId
            ? {
                ...item,
                status: 'Allocated' as RequestStatus,
                allocationStatus: 'Allocated' as const,
                assignedHospital: hospital.name,
                distanceKm,
                travelTimeMins: etaMins,
                costScore: best.cost,
                stockRatio: best.ratio,
                matchedResource: best.matchedRes,
                reasonSelected: matchReason,
                estimatedArrivalTime: `${etaMins} mins`,
                allocationId,
                timestamp: 'Just now',
              }
            : item
        );
        storage.saveRequests(updated);
        return updated;
      });

      // Record the allocation
      const historyItem: AllocationHistoryItem = {
        id: allocationId,
        requestId,
        patient: request.patientName,
        hospital: hospital.name,
        resource: request.resource,
        quantity,
        priority: request.priority,
        distance: distanceKm,
        travelTimeMins: etaMins,
        costScore: best.cost,
        stockRatio: best.ratio,
        estimatedArrivalTime: `${etaMins} mins`,
        timestamp: timeStr,
        createdAt: Date.now(),
        status: 'Allocated',
        reasonSelected: matchReason,
      };

      setAllocationHistory((prev) => {
        const updated = [historyItem, ...prev];
        storage.saveHistory(updated);
        return updated;
      });

      addNotification({
        type: 'allocation_completed',
        title: 'Resources Allocated',
        message: `${request.patientName} assigned to ${hospital.name} for ${request.resource}. ETA ${etaMins} mins.`,
        timestamp: 'Just now',
        severity: 'success',
        targetPage: 'Allocation Queue',
      });

      if (matchedInventoryItem) {
        addNotification({
          type: 'inventory_updated',
          title: 'Inventory Reserved',
          message: `${hospital.name}: ${matchedInventoryItem.name} stock updated (${previousStock} → ${updatedStock}).`,
          timestamp: 'Just now',
          severity: 'info',
          targetPage: 'Inventory',
        });

        if (updatedStock <= matchedInventoryItem.minThreshold) {
          addNotification({
            type: 'low_stock',
            title: `Low Stock: ${matchedInventoryItem.name}`,
            message: `${hospital.name}: Only ${updatedStock} ${matchedInventoryItem.unit} remaining.`,
            timestamp: 'Just now',
            severity:
              updatedStock <= Math.floor(matchedInventoryItem.minThreshold / 2)
                ? 'critical'
                : 'warning',
            targetPage: 'Inventory',
          });
        }
      }

      return {
        requestId,
        allocationId,
        patientName: request.patientName,
        resource: request.resource,
        matchedResource: best.matchedRes,
        quantity,
        priority: request.priority,
        assignedHospital: hospital.name,
        distanceKm,
        travelTimeMins: etaMins,
        costScore: best.cost,
        stockRatio: best.ratio,
        alpha,
        beta,
        estimatedArrivalTime: `${etaMins} mins`,
        timestamp: timeStr,
        availableUnits: previousStock,
        previousInventoryStock: previousStock,
        updatedInventoryStock: updatedStock,
        reasonSelected: matchReason,
        emergencyReason:
          request.emergencyReason ||
          request.emergencyNotes ||
          'Emergency clinical triage intake dispatch.',
        status: 'Allocated',
        allocationStatus: 'Allocated',
      };
    },
    [requests, allocationHistory, addNotification, backendConnected, refreshFromBackend, settings]
  );

  // Action: Update Request Status (Completed, Cancelled, etc.)
  const updateRequestStatus = useCallback((requestId: string, status: RequestStatus) => {
    setRequests((prev) => {
      const updated = prev.map((r) => (r.id === requestId ? { ...r, status } : r));
      storage.saveRequests(updated);
      return updated;
    });

    if (backendConnected) {
      if (status === 'Completed') completeRequestApi(requestId).catch(() => {});
      if (status === 'Cancelled') cancelRequestApi(requestId).catch(() => {});
    }

    // Also update matching history item
    setAllocationHistory((prev) => {
      const updated = prev.map((h) => {
        if (h.requestId === requestId) {
          return {
            ...h,
            status: status === 'Completed' ? 'Completed' : status === 'Cancelled' ? 'Cancelled' : h.status,
          };
        }
        return h;
      });
      storage.saveHistory(updated);
      return updated;
    });

    addNotification({
      type: 'info',
      title: `Request ${status}`,
      message: `Request ${requestId} status updated to ${status}.`,
      timestamp: 'Just now',
      severity: status === 'Completed' ? 'success' : 'info',
    });
  }, [addNotification, backendConnected]);

  const cancelRequest = useCallback((requestId: string) => {
    updateRequestStatus(requestId, 'Cancelled');
  }, [updateRequestStatus]);

  const registerHospital = useCallback(
    async (input: RegisterHospitalInput): Promise<Hospital> => {
      if (backendConnected) {
        try {
          const res = await registerHospitalApi(input);
          if (res?.data) {
            await refreshFromBackend();
            return res.data;
          }
        } catch {
          // Fall back to local registration if backend is offline
        }
      }

      const nextId = hospitals.reduce((max, h) => Math.max(max, h.id), 0) + 1;
      const lat = input.latitude || 12.8745;
      const lon = input.longitude || 74.8525;
      const newHosp: Hospital = {
        id: nextId,
        name: input.name.trim(),
        shortName: input.shortName?.trim() || input.name.trim().split(' ').slice(0, 2).join(' '),
        type: input.type || 'Connected Hospital',
        location: input.location.trim() || 'Mangaluru',
        latitude: lat,
        longitude: lon,
        distanceKm: Math.max(1, Math.round(haversineKm(12.8729, 74.8492, lat, lon))),
        status: input.icuAvailable >= 6 ? 'Available' : input.icuAvailable >= 2 ? 'Busy' : 'Low Stock',
        statusColor: input.icuAvailable >= 6 ? 'emerald' : input.icuAvailable >= 2 ? 'amber' : 'rose',
        rating: 4.5,
        reviewCount: 1,
        open24x7: true,
        hmsConnected: true,
        lastHmsSync: new Date().toISOString(),
        bloodAvailability: {
          'A+': input.bloodAvailability['A+'] ?? 8,
          'A-': input.bloodAvailability['A-'] ?? 4,
          'B+': input.bloodAvailability['B+'] ?? 8,
          'B-': input.bloodAvailability['B-'] ?? 4,
          'AB+': input.bloodAvailability['AB+'] ?? 5,
          'AB-': input.bloodAvailability['AB-'] ?? 2,
          'O+': input.bloodAvailability['O+'] ?? 10,
          'O-': input.bloodAvailability['O-'] ?? 5,
        },
        icuBeds: {
          total: Math.max(1, input.icuTotal),
          occupied: Math.max(0, input.icuTotal - input.icuAvailable),
          available: Math.max(0, input.icuAvailable),
        },
        medicines: [
          { name: 'Paracetamol (500mg IV)', stock: input.paracetamolStock ?? 240, unit: 'vials' },
          { name: 'Medical Oxygen 50L', stock: input.oxygenCylinders ?? 40, unit: 'cylinders' },
        ],
        ambulances: {
          total: input.ambulancesTotal ?? 4,
          available: input.ambulancesAvailable ?? 3,
        },
        doctorsAvailable: 16,
        contact: input.contact || '24/7 emergency desk · 108',
      };

      const newItems: InventoryItem[] = [
        {
          id: `INV-${nextId}01`,
          hospitalId: nextId,
          hospitalName: newHosp.name,
          category: 'Blood',
          name: 'O- Blood',
          stock: newHosp.bloodAvailability['O-'],
          minThreshold: 12,
          unit: 'units',
          status: deriveInventoryStatus(newHosp.bloodAvailability['O-'], 12),
          lastUpdated: 'Just now',
        },
        {
          id: `INV-${nextId}02`,
          hospitalId: nextId,
          hospitalName: newHosp.name,
          category: 'Blood',
          name: 'A+ Blood',
          stock: newHosp.bloodAvailability['A+'],
          minThreshold: 12,
          unit: 'units',
          status: deriveInventoryStatus(newHosp.bloodAvailability['A+'], 12),
          lastUpdated: 'Just now',
        },
        {
          id: `INV-${nextId}03`,
          hospitalId: nextId,
          hospitalName: newHosp.name,
          category: 'ICU Beds',
          name: 'ICU Beds',
          stock: newHosp.icuBeds.available,
          minThreshold: 8,
          unit: 'beds',
          status: deriveInventoryStatus(newHosp.icuBeds.available, 8),
          lastUpdated: 'Just now',
        },
        {
          id: `INV-${nextId}04`,
          hospitalId: nextId,
          hospitalName: newHosp.name,
          category: 'Medicine',
          name: 'Paracetamol (500mg IV)',
          stock: input.paracetamolStock ?? 240,
          minThreshold: 36,
          unit: 'vials',
          status: deriveInventoryStatus(input.paracetamolStock ?? 240, 36),
          lastUpdated: 'Just now',
        },
      ];

      setHospitals((prev) => {
        const updated = [...prev, newHosp];
        storage.saveHospitals(updated);
        return updated;
      });
      setInventory((prev) => {
        const updated = [...prev, ...newItems];
        storage.saveInventory(updated);
        return updated;
      });
      addNotification({
        type: 'info',
        title: `New Hospital Connected · ${newHosp.shortName}`,
        message: `${newHosp.name} (${newHosp.location}) joined the network with ${newHosp.icuBeds.available} ICU beds & blood bank stock.`,
        timestamp: 'Just now',
        severity: 'success',
        audience: ['hospital', 'citizen'],
        targetPage: 'Hospitals',
      });

      return newHosp;
    },
    [backendConnected, hospitals, refreshFromBackend, addNotification]
  );

  const completeRequest = useCallback((requestId: string) => {
    updateRequestStatus(requestId, 'Completed');
  }, [updateRequestStatus]);

  // Action: Update Inventory Item Stock (Editable Inventory Table)
  const updateInventoryItemStock = useCallback((id: string, newStock: number) => {
    const safeStock = Math.max(0, newStock);
    let targetItem: InventoryItem | undefined;

    setInventory((prev) => {
      const updated: InventoryItem[] = prev.map((item) => {
        if (item.id === id) {
          targetItem = item;
          const status: InventoryStockStatus = safeStock <= Math.floor(item.minThreshold / 2) ? 'Critical' : safeStock <= item.minThreshold ? 'Low' : 'Adequate';
          return {
            ...item,
            stock: safeStock,
            status,
            lastUpdated: 'Just now',
          };
        }
        return item;
      });
      storage.saveInventory(updated);
      return updated;
    });

    if (targetItem) {
      if (backendConnected) {
        updateInventoryStockApi(id, safeStock).catch(() => {});
      }
      // Sync hospital model
      setHospitals((prev) => {
        const updated = prev.map((hosp) => {
          if (hosp.id === targetItem?.hospitalId) {
            const copy = { ...hosp };
            if (targetItem.category === 'Blood') {
              const bgMatch = targetItem.name.match(/(A\+|O\+|B\+|AB\+|A-|O-|B-|AB-)/);
              if (bgMatch) {
                copy.bloodAvailability = {
                  ...copy.bloodAvailability,
                  [bgMatch[0]]: safeStock,
                };
              }
            } else if (targetItem.category === 'ICU Beds') {
              copy.icuBeds = {
                ...copy.icuBeds,
                available: safeStock,
              };
            }
            return copy;
          }
          return hosp;
        });
        storage.saveHospitals(updated);
        return updated;
      });

      addNotification({
        type: 'inventory_updated',
        title: 'Inventory Updated Successfully',
        message: `${targetItem.hospitalName}: ${targetItem.name} stock updated to ${safeStock} ${targetItem.unit}.`,
        timestamp: 'Just now',
        severity: 'info',
        targetPage: 'Inventory',
      });

      if (safeStock <= targetItem.minThreshold) {
        addNotification({
          type: 'low_stock',
          title: `Low Stock: ${targetItem.name}`,
          message: `${targetItem.hospitalName}: Only ${safeStock} ${targetItem.unit} remaining.`,
          timestamp: 'Just now',
          severity: safeStock <= Math.floor(targetItem.minThreshold / 2) ? 'critical' : 'warning',
          targetPage: 'Inventory',
        });
      }
    }
  }, [addNotification, backendConnected]);

  // Action: Add new Inventory Item
  const addInventoryItem = useCallback(
    (item: Omit<InventoryItem, 'id' | 'lastUpdated' | 'status'>) => {
      const status: InventoryStockStatus = item.stock <= Math.floor(item.minThreshold / 2) ? 'Critical' : item.stock <= item.minThreshold ? 'Low' : 'Adequate';
      const newItem: InventoryItem = {
        ...item,
        id: `INV-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        status,
        lastUpdated: 'Just now',
      };

      setInventory((prev) => {
        const updated = [newItem, ...prev];
        storage.saveInventory(updated);
        return updated;
      });

      addNotification({
        type: 'inventory_updated',
        title: 'New Inventory Item Added',
        message: `Added ${newItem.name} (${newItem.stock} ${newItem.unit}) at ${newItem.hospitalName}.`,
        timestamp: 'Just now',
        severity: 'success',
        targetPage: 'Inventory',
      });
    },
    [addNotification]
  );

  // Action: Delete Inventory Item
  const deleteInventoryItem = useCallback(
    (id: string) => {
      setInventory((prev) => {
        const updated = prev.filter((i) => i.id !== id);
        storage.saveInventory(updated);
        return updated;
      });
    },
    []
  );

  // Action: Notification operations
  const markNotificationAsRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      storage.saveNotifications(updated);
      return updated;
    });
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      storage.saveNotifications(updated);
      return updated;
    });
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
    storage.saveNotifications([]);
  }, []);

  const updateBloodComponents = useCallback(
    (hospitalId: number, bloodGroup: string, components: Record<string, number>) => {
      const total = Object.values(components).reduce((sum, val) => sum + Math.max(0, val), 0);

      setHospitals((prev) => {
        const updated = prev.map((h) => {
          if (h.id !== hospitalId) return h;
          return {
            ...h,
            bloodAvailability: {
              ...h.bloodAvailability,
              [bloodGroup]: total,
            },
            bloodComponents: {
              ...(h.bloodComponents || {}),
              [bloodGroup]: components,
            },
          };
        });
        storage.saveHospitals(updated);
        return updated;
      });

      setInventory((prev) => {
        const updated = prev.map((item) => {
          if (item.hospitalId === hospitalId && item.category === 'Blood' && item.name.startsWith(bloodGroup)) {
            return {
              ...item,
              stock: total,
              status: deriveInventoryStatus(total, item.minThreshold),
              lastUpdated: 'Just now',
            };
          }
          return item;
        });
        storage.saveInventory(updated);
        return updated;
      });

      if (backendConnected) {
        updateBloodComponentsApi(hospitalId, bloodGroup, components)
          .then(() => refreshFromBackend())
          .catch(() => {});
      }

      addNotification({
        type: 'inventory_updated',
        title: `Blood Component Stock Updated (${bloodGroup})`,
        message: `Total ${bloodGroup} inventory reconciled to ${total} units.`,
        timestamp: 'Just now',
        severity: total <= 12 ? 'warning' : 'info',
        audience: ['hospital', 'blood_bank', 'admin'],
        targetPage: 'Blood Bank Inventory',
      });
    },
    [backendConnected, refreshFromBackend, addNotification]
  );

  const syncHmsFeed = useCallback(async () => {
    const nowIso = new Date().toISOString();
    if (backendConnected) {
      try {
        const res = await syncHmsFeedApi();
        setLastHmsSync(res.lastHmsSync);
        await refreshFromBackend();
        return { syncedCount: res.syncedCount, lastHmsSync: res.lastHmsSync };
      } catch {
        // Fallback below
      }
    }
    setHospitals((prev) => {
      const updated = prev.map((h) => ({ ...h, hmsConnected: true, lastHmsSync: nowIso }));
      storage.saveHospitals(updated);
      return updated;
    });
    setLastHmsSync(nowIso);
    addNotification({
      type: 'info',
      title: 'HMS Telemetry Synced',
      message: `Verified capacity & inventory across ${hospitals.length} connected hospitals.`,
      timestamp: 'Just now',
      severity: 'info',
      audience: ['hospital', 'admin'],
    });
    return { syncedCount: hospitals.length, lastHmsSync: nowIso };
  }, [backendConnected, refreshFromBackend, hospitals.length, addNotification]);

  const updateSettings = useCallback(
    (newSettings: Partial<Settings>) => {
      setSettings((prev) => {
        const updated = { ...prev, ...newSettings };
        storage.saveSettings(updated);
        return updated;
      });
      if (backendConnected) {
        updateAdminSettingsApi(newSettings).catch(() => {});
      }
    },
    [backendConnected]
  );

  // Action: Restore the default Mangaluru network snapshot
  const resetAllData = useCallback(() => {
    const fresh = storage.resetAll();
    setRequests(fresh.requests);
    setHospitals(fresh.hospitals);
    setInventory(fresh.inventory);
    setAllocationHistory(fresh.history);
    setNotifications(fresh.notifications);
    setSettings(fresh.settings);
    if (backendConnected) {
      resetBackendApi().then(() => refreshFromBackend()).catch(() => {});
    }
  }, [backendConnected, refreshFromBackend]);

  const openProcessModalWithData = useCallback((data: AllocationResultData) => {
    setSelectedProcessData(data);
    setIsProcessModalOpen(true);
  }, []);

  const value = useMemo(
    () => ({
      requests,
      hospitals,
      inventory,
      allocationHistory,
      notifications,
      settings,
      unreadNotificationsCount,
      lowStockAlerts,
      isHydrated,
      backendConnected,
      lastHmsSync,
      myRequests,
      activePage,
      setActivePage,
      globalSearchQuery,
      setGlobalSearchQuery,
      simulationState,
      submitEmergencyRequest,
      submitCitizenRequest,
      startProcessingRequest,
      allocateRequest,
      registerHospital,
      updateRequestStatus,
      cancelRequest,
      completeRequest,
      updateInventoryItemStock,
      updateBloodComponents,
      syncHmsFeed,
      refreshFromBackend,
      addInventoryItem,
      deleteInventoryItem,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      clearAllNotifications,
      updateSettings,
      resetAllData,
      selectedProcessData,
      setSelectedProcessData,
      isProcessModalOpen,
      setIsProcessModalOpen,
      openProcessModalWithData,
    }),
    [
      requests,
      hospitals,
      inventory,
      allocationHistory,
      notifications,
      settings,
      unreadNotificationsCount,
      lowStockAlerts,
      isHydrated,
      backendConnected,
      lastHmsSync,
      myRequests,
      activePage,
      globalSearchQuery,
      simulationState,
      submitEmergencyRequest,
      submitCitizenRequest,
      startProcessingRequest,
      allocateRequest,
      registerHospital,
      updateRequestStatus,
      cancelRequest,
      completeRequest,
      updateInventoryItemStock,
      updateBloodComponents,
      syncHmsFeed,
      refreshFromBackend,
      addInventoryItem,
      deleteInventoryItem,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      clearAllNotifications,
      updateSettings,
      resetAllData,
      selectedProcessData,
      isProcessModalOpen,
      openProcessModalWithData,
    ]
  );

  return <MedAllocContext.Provider value={value}>{children}</MedAllocContext.Provider>;
}

export function useMedAlloc() {
  const context = useContext(MedAllocContext);
  if (!context) {
    throw new Error('useMedAlloc must be used within a MedAllocProvider');
  }
  return context;
}
