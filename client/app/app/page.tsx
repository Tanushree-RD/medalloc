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

const CITIZEN_PAGES: AppPage[] = [
  'Dashboard',
  'Submit Emergency Request',
  'Track Request Status',
  'Nearby Hospitals',
  'Available Blood Banks',
  'Emergency Contacts',
  'Request History',
  'Profile',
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
  'About',
];

function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="min-h-screen bg-[#fafafc] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-6 w-6 rounded-full border-2 border-neutral-900 border-t-transparent animate-spin" />
        <span className="text-xs font-medium text-neutral-400">{label}</span>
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
  const [selectedHospitalIdForDetails, setSelectedHospitalIdForDetails] = useState<number | null>(
    null
  );

  useEffect(() => {
    if (isHydrated && !user) {
      router.replace('/');
    }
  }, [isHydrated, user, router]);

  // Reset the workspace whenever a different account signs in.
  useEffect(() => {
    if (isHydrated && user) {
      setActivePage('Dashboard');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isHydrated]);

  if (!isHydrated || !user) {
    return <LoadingScreen label="Initializing MedAlloc..." />;
  }

  const allowedPages = user.role === 'citizen' ? CITIZEN_PAGES : HOSPITAL_PAGES;
  const page = allowedPages.includes(activePage) ? activePage : 'Dashboard';

  const handleSelectHospitalDetails = (hospitalId: number) => {
    setSelectedHospitalIdForDetails(hospitalId);
    setActivePage('Hospitals');
  };

  return (
    <div className="min-h-screen bg-[#fafafc] text-neutral-950 flex font-sans antialiased selection:bg-neutral-950 selection:text-white">
      <AppSidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AppTopBar onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto px-5 sm:px-8 lg:px-12 py-8 sm:py-10 max-w-7xl mx-auto w-full">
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
              {page === 'Request History' && (
                <RequestHistoryView onNavigate={setActivePage} />
              )}
              {page === 'Profile' && <CitizenProfileView />}
            </>
          ) : (
            <>
              {page === 'Dashboard' && (
                <DashboardView
                  onNavigateToRequests={() => setActivePage('Emergency Requests')}
                  onNavigateToHospitals={() => setActivePage('Hospitals')}
                  onNavigateToInventory={() => setActivePage('Inventory')}
                  onNavigateToHistory={() => setActivePage('Allocation History')}
                  onNavigateToQueue={() => setActivePage('Allocation Queue')}
                  onSelectHospitalDetails={handleSelectHospitalDetails}
                />
              )}

              {page === 'Emergency Requests' && (
                <EmergencyRequestsView onOpenProcessModal={openProcessModalWithData} />
              )}

              {page === 'Allocation Queue' && (
                <AllocationQueueView onNavigate={setActivePage} />
              )}

              {page === 'Hospitals' && (
                <HospitalsView initialSelectedHospitalId={selectedHospitalIdForDetails} />
              )}

              {page === 'Inventory' && <InventoryView />}

              {page === 'Allocation History' && <AllocationHistoryView />}

              {page === 'Notifications' && <NotificationsView />}

              {page === 'Analytics' && <HospitalAnalyticsView />}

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
