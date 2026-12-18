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
        <div className="h-8 w-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
          <AlertTriangle className="h-4 w-4 stroke-[1.9]" />
        </div>
      );
    }
    if (type === 'allocation_completed') {
      return (
        <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
          <CheckCircle2 className="h-4 w-4 stroke-[1.9]" />
        </div>
      );
    }
    if (type === 'inventory_updated') {
      return (
        <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
          <Package className="h-4 w-4 stroke-[1.9]" />
        </div>
      );
    }
    return (
      <div className="h-8 w-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
        <Info className="h-4 w-4 stroke-[1.9]" />
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#fcf8f3]/80 backdrop-blur-xl border-b border-stone-900/15 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: menu & search */}
      <div className="flex items-center gap-3 flex-1 max-w-md min-w-0">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition shrink-0"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5 stroke-[1.9]" />
        </button>

        <div className="relative w-full group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none group-focus-within:text-emerald-600 transition-colors" />
          <input
            type="text"
            value={globalSearchQuery}
            onChange={(event) => setGlobalSearchQuery(event.target.value)}
            placeholder={isCitizen ? 'Search hospitals, requests...' : 'Search requests, hospitals, stock...'}
            className="w-full h-9 pl-9 pr-9 rounded-xl bg-slate-100/80 hover:bg-slate-100 focus:bg-white text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 border border-transparent focus:border-emerald-500/40 transition-all"
          />
          {globalSearchQuery && (
            <button
              onClick={() => setGlobalSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-md transition"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right: status, notifications, profile */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {isCitizen ? (
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-medium text-slate-500">
              {activeCitizenRequests > 0
                ? `${activeCitizenRequests} active request${activeCitizenRequests === 1 ? '' : 's'}`
                : 'Network online'}
            </span>
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-medium text-slate-500">
              {hospitals.length} hospitals online
            </span>
          </div>
        )}

        <a
          href="tel:108"
          className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-rose-50 text-rose-700 border border-rose-100 text-[11px] font-semibold hover:bg-rose-100 transition"
        >
          <Phone className="h-3.5 w-3.5" />
          108
        </a>

        {!isCitizen && (
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => {
                setShowNotifications((previous) => !previous);
                setShowProfileMenu(false);
              }}
              className="relative p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              aria-label="View notifications"
            >
              <Bell className="h-4 w-4 stroke-[1.9]" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] font-semibold flex items-center justify-center ring-2 ring-white">
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 overflow-hidden z-50 animate-in fade-in duration-150">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold tracking-tight text-slate-950">
                      Notifications
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {unreadNotificationsCount} unread
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {unreadNotificationsCount > 0 && (
                      <button
                        onClick={markAllNotificationsAsRead}
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                        title="Mark all as read"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        onClick={clearAllNotifications}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Clear all"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="px-3 py-2 border-b border-slate-100 flex gap-1">
                  <button
                    onClick={() => setNotificationTab('all')}
                    className={`text-[11px] px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                      notificationTab === 'all'
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setNotificationTab('unread')}
                    className={`text-[11px] px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                      notificationTab === 'unread'
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Unread
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {displayedNotifications.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      No notifications yet
                    </div>
                  ) : (
                    displayedNotifications.map((notification) => (
                      <div
                        key={notification.id}
                        onClick={() => handleNotificationClick(notification)}
                        className={`p-3.5 flex items-start gap-3 hover:bg-slate-50 transition cursor-pointer ${
                          !notification.read ? 'bg-emerald-50/30' : ''
                        }`}
                      >
                        {getNotificationIcon(notification.type, notification.severity)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`text-xs ${
                                !notification.read
                                  ? 'font-semibold text-slate-900'
                                  : 'font-medium text-slate-700'
                              }`}
                            >
                              {notification.title}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {notification.timestamp}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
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
                  className="w-full py-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 border-t border-slate-100 transition"
                >
                  Open notification center
                </button>
              </div>
            )}
          </div>
        )}

        {/* Profile menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setShowProfileMenu((previous) => !previous);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 pl-1.5 sm:pl-2 sm:border-l sm:border-slate-200 cursor-pointer group"
            aria-label="Open account menu"
          >
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-[11px] font-semibold">
              {user?.avatarInitials}
            </div>
            <span className="text-xs font-medium text-slate-700 hidden sm:inline max-w-[110px] truncate">
              {user?.name}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block group-hover:text-slate-700 transition" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 overflow-hidden z-50 animate-in fade-in duration-150">
              <div className="p-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center text-[11px] font-semibold">
                    {user?.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-950 truncate">{user?.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">
                      {user ? ROLE_LABELS[user.role] : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-1.5">
                {isCitizen && (
                  <button
                    onClick={() => {
                      setActivePage('Profile');
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-600 hover:text-slate-950 hover:bg-slate-50 transition"
                  >
                    <UserRound className="h-3.5 w-3.5 text-slate-400" />
                    My profile
                  </button>
                )}

                {!isCitizen && (
                  <button
                    onClick={() => {
                      setActivePage('Notifications');
                      setShowProfileMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-600 hover:text-slate-950 hover:bg-slate-50 transition"
                  >
                    <BellRing className="h-3.5 w-3.5 text-slate-400" />
                    Notification center
                  </button>
                )}

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>

              <div className="px-4 py-2 border-t border-slate-100 bg-slate-50/60">
                <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
