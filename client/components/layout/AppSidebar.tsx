'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  AlertTriangle,
  Building2,
  Package,
  History,
  Info,
  X,
  LogOut,
  BarChart3,
  BellRing,
  ListChecks,
  Phone,
  UserRound,
  Droplet,
  Plus,
  Activity,
  Cpu,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { AppPage, useMedAlloc } from '@/context/MedAllocContext';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/lib/auth';

interface AppSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  name: AppPage;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

export function AppSidebar({ mobileOpen, onCloseMobile }: AppSidebarProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const {
    activePage,
    setActivePage,
    requests,
    myRequests,
    lowStockAlerts,
    unreadNotificationsCount,
    backendConnected,
  } = useMedAlloc();

  const role = user?.role || 'citizen';

  const activeHospitalRequests = requests.filter(
    (request) =>
      request.status === 'Pending' ||
      request.status === 'Processing' ||
      request.status === 'Allocated'
  ).length;

  const queueCount = requests.filter(
    (request) => request.status === 'Pending' || request.status === 'Processing'
  ).length;

  const activeCitizenRequests = myRequests.filter(
    (request) =>
      request.status === 'Pending' ||
      request.status === 'Processing' ||
      request.status === 'Allocated'
  ).length;

  const citizenNavGroups: NavGroup[] = [
    {
      label: 'Overview',
      items: [
        { name: 'Dashboard', icon: LayoutDashboard },
        {
          name: 'Track Request Status',
          icon: Activity,
          badge: activeCitizenRequests > 0 ? activeCitizenRequests : undefined,
        },
      ],
    },
    {
      label: 'Emergency',
      items: [
        { name: 'Submit Emergency Request', icon: Plus },
        { name: 'Nearby Hospitals', icon: Building2 },
        { name: 'Available Blood Banks', icon: Droplet },
        { name: 'Emergency Contacts', icon: Phone },
      ],
    },
    {
      label: 'Account',
      items: [
        {
          name: 'Citizen Notifications',
          icon: BellRing,
          badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
        },
        { name: 'Request History', icon: History },
        { name: 'Profile', icon: UserRound },
      ],
    },
  ];

  const bloodBankNavGroups: NavGroup[] = [
    {
      label: 'Blood Bank',
      items: [
        { name: 'Blood Bank Inventory', icon: Droplet },
        { name: 'Donor Compatibility', icon: Activity },
        {
          name: 'Allocation Queue',
          icon: ListChecks,
          badge: queueCount > 0 ? queueCount : undefined,
        },
      ],
    },
    {
      label: 'Network',
      items: [
        { name: 'Hospitals', icon: Building2 },
        {
          name: 'Notifications',
          icon: BellRing,
          badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
        },
        { name: 'About', icon: Info },
      ],
    },
  ];

  const adminNavGroups: NavGroup[] = [
    {
      label: 'Command',
      items: [
        { name: 'Command Center', icon: ShieldCheck },
        { name: 'System & Integrations', icon: Cpu },
        { name: 'Demand Forecasting', icon: TrendingUp },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          name: 'Allocation Queue',
          icon: ListChecks,
          badge: queueCount > 0 ? queueCount : undefined,
        },
        { name: 'Hospitals', icon: Building2 },
        {
          name: 'Inventory',
          icon: Package,
          badge: lowStockAlerts.length > 0 ? lowStockAlerts.length : undefined,
        },
        { name: 'Analytics', icon: BarChart3 },
        {
          name: 'Notifications',
          icon: BellRing,
          badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
        },
      ],
    },
  ];

  const hospitalNavGroups: NavGroup[] = [
    {
      label: 'Workspace',
      items: [
        { name: 'Dashboard', icon: LayoutDashboard },
        {
          name: 'Emergency Requests',
          icon: AlertTriangle,
          badge: activeHospitalRequests > 0 ? activeHospitalRequests : undefined,
        },
        {
          name: 'Allocation Queue',
          icon: ListChecks,
          badge: queueCount > 0 ? queueCount : undefined,
        },
        { name: 'Hospitals', icon: Building2 },
        {
          name: 'Inventory',
          icon: Package,
          badge: lowStockAlerts.length > 0 ? lowStockAlerts.length : undefined,
        },
      ],
    },
    {
      label: 'Records',
      items: [
        { name: 'Allocation History', icon: History },
        {
          name: 'Notifications',
          icon: BellRing,
          badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
        },
        { name: 'Analytics', icon: BarChart3 },
        { name: 'Demand Forecasting', icon: TrendingUp },
      ],
    },
    {
      label: 'System',
      items: [{ name: 'About', icon: Info }],
    },
  ];

  const navGroups =
    role === 'citizen'
      ? citizenNavGroups
      : role === 'blood_bank'
      ? bloodBankNavGroups
      : role === 'admin'
      ? adminNavGroups
      : hospitalNavGroups;

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/25 backdrop-blur-sm lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[268px] bg-[#fcf8f3]/85 backdrop-blur-xl border-r border-stone-900/15 flex flex-col justify-between transition-transform duration-200 ease-in-out shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-stone-900/10 shrink-0">
            <div className="flex items-center gap-3">
              <Image
                src="/medalloc-logo.png"
                alt="MedAlloc logo"
                width={40}
                height={36}
                className="h-9 w-auto rounded-xl bg-white p-0.5 border border-stone-900/20 shadow-xs object-contain"
              />
              <div>
                <span className="font-serif font-semibold text-base tracking-tight text-stone-950 block leading-tight">
                  MedAlloc
                </span>
                <span className="text-[11px] font-medium text-slate-400 block tracking-normal mt-0.5">
                  {role === 'citizen'
                    ? 'Citizen portal'
                    : role === 'blood_bank'
                    ? 'Blood bank desk'
                    : role === 'admin'
                    ? 'Command center'
                    : 'Hospital console'}{' '}
                  · {backendConnected ? 'API Live' : 'Local'}
                </span>
              </div>
            </div>

            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="px-3 py-4 space-y-5 overflow-y-auto flex-1">
            {navGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {group.label}
                </div>

                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.name;

                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        setActivePage(item.name);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-[13px] transition-all duration-150 group cursor-pointer border ${
                        isActive
                          ? 'bg-[#bed4a8]/65 border-stone-900/40 text-stone-950 font-semibold'
                          : 'border-transparent text-stone-700 hover:text-stone-950 hover:bg-white/60 font-medium'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 stroke-[1.9] transition-colors shrink-0 ${
                            isActive
                              ? 'text-stone-950'
                              : 'text-stone-500 group-hover:text-stone-800'
                          }`}
                        />
                        <span className="truncate">{item.name}</span>
                      </div>

                      {item.badge !== undefined && (
                        <span
                          className={`text-[10px] font-semibold min-w-5 text-center px-1.5 py-0.5 rounded-full shrink-0 border ${
                            isActive
                              ? 'bg-white border-stone-900/25 text-stone-950'
                              : 'bg-[#fcf9f5] border-stone-900/15 text-stone-700'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* User */}
        <div className="p-3 border-t border-stone-900/10 shrink-0">
          <div className="flex items-center gap-2.5 rounded-2xl px-2 py-2 hover:bg-white/60 transition group">
            <div className="h-9 w-9 rounded-full bg-[#b7cbe3] border border-stone-900/40 text-stone-950 flex items-center justify-center text-[11px] font-semibold shrink-0">
              {user?.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">{user?.name}</p>
              <p className="text-[11px] text-slate-400 truncate">
                {user ? ROLE_LABELS[user.role] : ''}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
