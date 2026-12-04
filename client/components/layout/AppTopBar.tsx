'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  Bell,
  Menu,
  Check,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Package,
  Info,
  X,
  Phone,
  LogOut,
  UserRound,
  BellRing,
  ChevronDown,
} from 'lucide-react';
import { useMedAlloc, AppPage } from '@/context/MedAllocContext';
import { useAuth } from '@/context/AuthContext';
import { NotificationItem } from '@/lib/types';
import { ROLE_LABELS } from '@/lib/auth';

interface AppTopBarProps {
  onOpenMobileSidebar: () => void;
}

export function AppTopBar({ onOpenMobileSidebar }: AppTopBarProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearAllNotifications,
    globalSearchQuery,
    setGlobalSearchQuery,
    setActivePage,
    hospitals,
    myRequests,
  } = useMedAlloc();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [notificationTab, setNotificationTab] = useState<'all' | 'unread'>('all');
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const isCitizen = user?.role === 'citizen';

  const activeCitizenRequests = myRequests.filter(
    (request) =>
      request.status === 'Pending' ||
      request.status === 'Processing' ||
      request.status === 'Allocated'
  ).length;

  // Close floating panels on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayedNotifications = notifications.filter((notification) => {
    if (notificationTab === 'unread') return !notification.read;
    return true;
  });

  const handleNotificationClick = (item: NotificationItem) => {
    markNotificationAsRead(item.id);
    if (item.targetPage) {
      setActivePage(item.targetPage as AppPage);
      setShowNotifications(false);
    }
  };

  const handleLogout = () => {
    setShowProfileMenu(false);
    logout();
    router.push('/');
  };

  const getNotificationIcon = (type: string, severity: string) => {
    if (severity === 'critical' || type === 'low_stock') {
      return (
        <div className="h-7 w-7 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
          <AlertTriangle className="h-3.5 w-3.5 stroke-[1.75]" />
        </div>
      );
    }
    if (type === 'allocation_completed') {
      return (
        <div className="h-7 w-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
          <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.75]" />
        </div>
      );
    }
    if (type === 'inventory_updated') {
      return (
        <div className="h-7 w-7 rounded-full bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
          <Package className="h-3.5 w-3.5 stroke-[1.75]" />
        </div>
      );
    }
    return (
      <div className="h-7 w-7 rounded-full bg-neutral-100 text-neutral-500 flex items-center justify-center shrink-0">
        <Info className="h-3.5 w-3.5 stroke-[1.75]" />
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-xl border-b border-black/[0.04] px-5 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
      {/* Left: Mobile menu & Global Search */}
      <div className="flex items-center gap-3 sm:gap-4 flex-1 max-w-lg min-w-0">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5 stroke-[1.75]" />
        </button>

        <div className="relative w-full max-w-sm group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none group-focus-within:text-neutral-900 transition-colors" />
          <input
            type="text"
            value={globalSearchQuery}
            onChange={(event) => setGlobalSearchQuery(event.target.value)}
            placeholder={
              isCitizen
                ? 'Search hospitals, blood banks, requests...'
                : 'Search network, patients, inventory...'
            }
            className="w-full h-9 pl-9 pr-14 rounded-full bg-neutral-100/70 hover:bg-neutral-100 focus:bg-white text-xs font-normal text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900/20 border border-transparent focus:border-neutral-200 transition-all"
          />
          {globalSearchQuery ? (
            <button
              onClick={() => setGlobalSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-neutral-400 hover:text-neutral-700 rounded-full"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          ) : (
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-neutral-400 bg-white px-1.5 py-0.5 rounded border border-black/[0.06] shadow-2xs pointer-events-none hidden sm:inline-block">
              ⌘K
            </kbd>
          )}
        </div>
      </div>

      {/* Right: Role-aware status, notifications, profile */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {isCitizen ? (
          <>
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-50 border border-black/[0.04]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
              <span className="text-xs font-normal text-neutral-500">
                {activeCitizenRequests > 0
                  ? `${activeCitizenRequests} active request${activeCitizenRequests === 1 ? '' : 's'}`
                  : 'Network online'}
              </span>
            </div>

            <a
              href="tel:108"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-rose-50 text-rose-700 border border-rose-100 text-[11px] font-medium hover:bg-rose-100 transition"
            >
              <Phone className="h-3 w-3" />
              <span className="hidden sm:inline">Call 108</span>
            </a>
          </>
        ) : (
          <>
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-50 border border-black/[0.04]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
              <span className="text-xs font-normal text-neutral-500">
                {hospitals.length} hubs online
              </span>
            </div>

            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => {
                  setShowNotifications((previous) => !previous);
                  setShowProfileMenu(false);
                }}
                className="relative p-2 rounded-full text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100/80 transition cursor-pointer"
                aria-label="View notifications"
              >
                <Bell className="h-4 w-4 stroke-[1.75]" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-neutral-950 ring-2 ring-white" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-black/[0.06] shadow-editorial-float overflow-hidden z-50 animate-in fade-in duration-150">
                  <div className="p-4 border-b border-black/[0.04] flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
                        Notifications
                      </h3>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        {unreadNotificationsCount} unread alert
                        {unreadNotificationsCount === 1 ? '' : 's'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      {unreadNotificationsCount > 0 && (
                        <button
                          onClick={markAllNotificationsAsRead}
                          className="p-1.5 text-xs text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition"
                          title="Mark all as read"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          onClick={clearAllNotifications}
                          className="p-1.5 text-xs text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Clear all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-2 border-b border-black/[0.03] bg-neutral-50/50 flex gap-2">
                    <button
                      onClick={() => setNotificationTab('all')}
                      className={`text-xs px-2.5 py-1 rounded-full font-medium transition cursor-pointer ${
                        notificationTab === 'all'
                          ? 'bg-neutral-950 text-white'
                          : 'text-neutral-500 hover:text-neutral-900'
                      }`}
                    >
                      All ({notifications.length})
                    </button>
                    <button
                      onClick={() => setNotificationTab('unread')}
                      className={`text-xs px-2.5 py-1 rounded-full font-medium transition cursor-pointer ${
                        notificationTab === 'unread'
                          ? 'bg-neutral-950 text-white'
                          : 'text-neutral-500 hover:text-neutral-900'
                      }`}
                    >
                      Unread ({unreadNotificationsCount})
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-black/[0.03]">
                    {displayedNotifications.length === 0 ? (
                      <div className="py-12 text-center text-xs text-neutral-400 font-normal">
                        No notifications to display
                      </div>
                    ) : (
                      displayedNotifications.map((notification) => (
                        <div
                          key={notification.id}
                          onClick={() => handleNotificationClick(notification)}
                          className={`p-3.5 flex items-start gap-3 hover:bg-neutral-50/80 transition cursor-pointer ${
                            !notification.read ? 'bg-neutral-50/40' : ''
                          }`}
                        >
                          {getNotificationIcon(notification.type, notification.severity)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-xs ${
                                  !notification.read
                                    ? 'font-medium text-neutral-900'
                                    : 'text-neutral-700'
                                }`}
                              >
                                {notification.title}
                              </span>
                              <span className="text-[10px] text-neutral-400 shrink-0">
                                {notification.timestamp}
                              </span>
                            </div>
                            <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2 leading-relaxed">
                              {notification.message}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setActivePage('Notifications');
                      setShowNotifications(false);
                    }}
                    className="w-full py-2.5 text-[11px] font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 border-t border-black/[0.04] transition"
                  >
                    Open notification center
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Profile menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setShowProfileMenu((previous) => !previous);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 pl-2 sm:pl-2.5 border-l border-black/[0.05] cursor-pointer group"
            aria-label="Open account menu"
          >
            <div
              className={`h-7 w-7 rounded-full flex items-center justify-center text-[11px] font-medium tracking-tight ${
                isCitizen ? 'bg-neutral-900 text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {user?.avatarInitials}
            </div>
            <span className="text-xs font-normal text-neutral-600 hidden sm:inline max-w-[110px] truncate">
              {user?.name}
            </span>
            <ChevronDown className="h-3 w-3 text-neutral-400 hidden sm:block group-hover:text-neutral-700 transition" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-black/[0.06] shadow-editorial-float overflow-hidden z-50 animate-in fade-in duration-150">
              <div className="p-4 border-b border-black/[0.04]">
                <div className="flex items-center gap-3">
                  <div
                    className={`h-9 w-9 rounded-full flex items-center justify-center text-[11px] font-semibold ${
                      isCitizen ? 'bg-neutral-900 text-white' : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {user?.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-950 truncate">
                      {user?.name}
                    </p>
                    <p className="text-[10px] text-neutral-400 truncate">
                      {user ? ROLE_LABELS[user.role] : ''}
                    </p>
                  </div>
                </div>
                {user?.role === 'hospital' && user.hospitalName && (
                  <p className="text-[10px] text-neutral-400 mt-2 leading-snug line-clamp-2">
                    {user.title} · {user.hospitalName}
                  </p>
                )}
              </div>

              <div className="p-1.5">
                {isCitizen && (
                  <button
                    onClick={() => {
                      setActivePage('Profile');
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 transition"
                  >
                    <UserRound className="h-3.5 w-3.5 text-neutral-400" />
                    My profile
                  </button>
                )}

                {!isCitizen && (
                  <button
                    onClick={() => {
                      setActivePage('Notifications');
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50 transition"
                  >
                    <BellRing className="h-3.5 w-3.5 text-neutral-400" />
                    Notification center
                  </button>
                )}

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>

              <div className="px-4 py-2 border-t border-black/[0.04] bg-neutral-50/50">
                <p className="text-[10px] text-neutral-400 truncate">{user?.email}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
