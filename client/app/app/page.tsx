'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AppPage, MedAllocProvider, useMedAlloc } from '@/context/MedAllocContext';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppTopBar } from '@/components/layout/AppTopBar';
import { DashboardView } from '@/components/views/DashboardView';
import { EmergencyRequestsView } from '@/components/views/EmergencyRequestsView';
import { HospitalsView } from '@/components/views/HospitalsView';
import { InventoryView } from '@/components/views/InventoryView';
import { AllocationHistoryView } from '@/components/views/AllocationHistoryView';
import { AboutView } from '@/components/views/AboutView';
import { AllocationQueueView } from '@/components/views/AllocationQueueView';
import { NotificationsView } from '@/components/views/NotificationsView';
import { HospitalAnalyticsView } from '@/components/views/HospitalAnalyticsView';
import { AllocationProcessModal } from '@/components/modals/AllocationProcessModal';
import { CitizenDashboardView } from '@/components/citizen/CitizenDashboardView';
import { SubmitEmergencyRequestView } from '@/components/citizen/SubmitEmergencyRequestView';
import { TrackRequestStatusView } from '@/components/citizen/TrackRequestStatusView';
import { NearbyHospitalsView } from '@/components/citizen/NearbyHospitalsView';
import { BloodBanksView } from '@/components/citizen/BloodBanksView';
import { EmergencyContactsView } from '@/components/citizen/EmergencyContactsView';
import { RequestHistoryView } from '@/components/citizen/RequestHistoryView';
import { CitizenProfileView } from '@/components/citizen/CitizenProfileView';
import { CitizenNotificationsView } from '@/components/citizen/CitizenNotificationsView';
import { BloodBankView } from '@/components/bloodbank/BloodBankView';
import { AdminCommandView } from '@/components/admin/AdminCommandView';

const CITIZEN_PAGES: AppPage[] = [
  'Dashboard',
  'Submit Emergency Request',
  'Track Request Status',
  'Nearby Hospitals',
  'Available Blood Banks',
  'Emergency Contacts',
  'Citizen Notifications',
  'Request History',
  'Profile',
];

const BLOOD_BANK_PAGES: AppPage[] = [
  'Blood Bank Inventory',
  'Donor Compatibility',
  'Allocation Queue',
  'Hospitals',
  'Notifications',
  'About',
];

const ADMIN_PAGES: AppPage[] = [
  'Command Center',
  'System & Integrations',
  'Demand Forecasting',
  'Allocation Queue',
  'Hospitals',
  'Inventory',
  'Analytics',
  'Notifications',
  'About',
];

const HOSPITAL_PAGES: AppPage[] = [
  'Dashboard',
  'Emergency Requests',
  'Allocation Queue',
  'Hospitals',
  'Inventory',
  'Allocation History',
  'Notifications',
  'Analytics',
  'Demand Forecasting',
  'About',
];

function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="min-h-screen bg-[#fafafc] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-6 w-6 rounded-full border-2 border-slate-900 border-t-transparent animate-spin" />
        <span className="text-xs font-medium text-slate-400">{label}</span>
      </div>
    </div>
  );
}

function MedAllocAppContent() {
  const { user } = useAuth();
  const router = useRouter();
  const {
    activePage,
    setActivePage,
    isProcessModalOpen,
    setIsProcessModalOpen,
    selectedProcessData,
    openProcessModalWithData,
    isHydrated,
  } = useMedAlloc();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    if (isHydrated && !user) {
      router.replace('/');
    }
  }, [isHydrated, user, router]);

  // Reset the workspace whenever a different account signs in.
  useEffect(() => {
    if (isHydrated && user) {
      if (user.role === 'blood_bank') {
        setActivePage('Blood Bank Inventory');
      } else if (user.role === 'admin') {
        setActivePage('Command Center');
      } else {
        setActivePage('Dashboard');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isHydrated]);

  if (!isHydrated || !user) {
    return <LoadingScreen label="Initializing MedAlloc..." />;
  }

  const allowedPages =
    user.role === 'citizen'
      ? CITIZEN_PAGES
      : user.role === 'blood_bank'
      ? BLOOD_BANK_PAGES
      : user.role === 'admin'
      ? ADMIN_PAGES
      : HOSPITAL_PAGES;
  const page = allowedPages.includes(activePage) ? activePage : allowedPages[0];

  return (
    <div className="app-canvas min-h-screen text-slate-950 flex font-sans antialiased selection:bg-emerald-200 selection:text-emerald-950">
      <AppSidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppTopBar onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1500px] mx-auto w-full">
          {user.role === 'citizen' ? (
            <>
              {page === 'Dashboard' && <CitizenDashboardView onNavigate={setActivePage} />}
              {page === 'Submit Emergency Request' && (
                <SubmitEmergencyRequestView onNavigate={setActivePage} />
              )}
              {page === 'Track Request Status' && (
                <TrackRequestStatusView onNavigate={setActivePage} />
              )}
              {page === 'Nearby Hospitals' && <NearbyHospitalsView />}
              {page === 'Available Blood Banks' && <BloodBanksView />}
              {page === 'Emergency Contacts' && <EmergencyContactsView />}
              {page === 'Citizen Notifications' && <CitizenNotificationsView />}
              {page === 'Request History' && (
                <RequestHistoryView onNavigate={setActivePage} />
              )}
              {page === 'Profile' && <CitizenProfileView />}
            </>
          ) : user.role === 'blood_bank' ? (
            <>
              {page === 'Blood Bank Inventory' && <BloodBankView initialTab="inventory" />}
              {page === 'Donor Compatibility' && <BloodBankView initialTab="compatibility" />}
              {page === 'Allocation Queue' && <AllocationQueueView onNavigate={setActivePage} />}
              {page === 'Hospitals' && <HospitalsView />}
              {page === 'Notifications' && <NotificationsView />}
              {page === 'About' && <AboutView />}
            </>
          ) : user.role === 'admin' ? (
            <>
              {page === 'Command Center' && <AdminCommandView initialTab="overview" />}
              {page === 'System & Integrations' && <AdminCommandView initialTab="integrations" />}
              {page === 'Demand Forecasting' && <HospitalAnalyticsView initialFocusForecast />}
              {page === 'Allocation Queue' && <AllocationQueueView onNavigate={setActivePage} />}
              {page === 'Hospitals' && <HospitalsView />}
              {page === 'Inventory' && <InventoryView />}
              {page === 'Analytics' && <HospitalAnalyticsView />}
              {page === 'Notifications' && <NotificationsView />}
              {page === 'About' && <AboutView />}
            </>
          ) : (
            <>
              {page === 'Dashboard' && (
                <DashboardView
                  onNavigateToRequests={() => setActivePage('Emergency Requests')}
                  onNavigateToHospitals={() => setActivePage('Hospitals')}
                  onNavigateToInventory={() => setActivePage('Inventory')}
                  onNavigateToQueue={() => setActivePage('Allocation Queue')}
                />
              )}

              {page === 'Emergency Requests' && (
                <EmergencyRequestsView onOpenProcessModal={openProcessModalWithData} />
              )}

              {page === 'Allocation Queue' && (
                <AllocationQueueView onNavigate={setActivePage} />
              )}

              {page === 'Hospitals' && (
                <HospitalsView />
              )}

              {page === 'Inventory' && <InventoryView />}

              {page === 'Allocation History' && <AllocationHistoryView />}

              {page === 'Notifications' && <NotificationsView />}

              {page === 'Analytics' && <HospitalAnalyticsView />}

              {page === 'Demand Forecasting' && <HospitalAnalyticsView initialFocusForecast />}

              {page === 'About' && <AboutView />}
            </>
          )}
        </main>
      </div>

      <AllocationProcessModal
        isOpen={isProcessModalOpen}
        onClose={() => setIsProcessModalOpen(false)}
        data={selectedProcessData}
      />
    </div>
  );
}

export default function MedAllocApp() {
  return (
    <MedAllocProvider>
      <MedAllocAppContent />
    </MedAllocProvider>
  );
}
