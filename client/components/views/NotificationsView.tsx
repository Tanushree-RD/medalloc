'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  ChevronRight,
  Info,
  Package,
  Trash2,
} from 'lucide-react';
import { AppPage, useMedAlloc } from '@/context/MedAllocContext';
import { NotificationItem } from '@/lib/types';

export function NotificationsView() {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearAllNotifications,
    setActivePage,
  } = useMedAlloc();

  const [tab, setTab] = useState<'all' | 'unread'>('all');

  const displayed = notifications.filter((notification) =>
    tab === 'unread' ? !notification.read : true
  );

  const criticalCount = notifications.filter(
    (notification) => notification.severity === 'critical'
  ).length;

  const handleOpen = (notification: NotificationItem) => {
    markNotificationAsRead(notification.id);
    if (notification.targetPage) {
      setActivePage(notification.targetPage as AppPage);
    }
  };

  const getIcon = (notification: NotificationItem) => {
    if (notification.severity === 'critical' || notification.type === 'low_stock') {
      return {
        icon: AlertTriangle,
        className: 'bg-rose-50 text-rose-600 border-rose-100',
      };
    }
    if (notification.type === 'allocation_completed') {
      return {
        icon: CheckCircle2,
        className: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      };
    }
    if (notification.type === 'inventory_updated') {
      return {
        icon: Package,
        className: 'bg-neutral-100 text-neutral-700 border-neutral-200',
      };
    }
    return {
      icon: Info,
      className: 'bg-blue-50 text-blue-600 border-blue-100',
    };
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950">
            Notifications
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-1 max-w-2xl leading-relaxed">
            Allocation confirmations, low-stock warnings, and network events in one operational
            inbox.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {unreadNotificationsCount > 0 && (
            <button
              onClick={markAllNotificationsAsRead}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white border border-black/[0.07] text-[11px] font-medium text-neutral-600 hover:text-neutral-950 transition"
            >
              <Check className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
          {notifications.length > 0 && (
            <button
              onClick={clearAllNotifications}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white border border-black/[0.07] text-[11px] font-medium text-neutral-500 hover:text-rose-600 hover:border-rose-200 transition"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>
      </div>

      <section className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total events', value: notifications.length, tone: 'bg-neutral-100 text-neutral-700' },
          { label: 'Unread', value: unreadNotificationsCount, tone: 'bg-blue-50 text-blue-700' },
          { label: 'Critical', value: criticalCount, tone: 'bg-rose-50 text-rose-700' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-4"
          >
            <div className={`h-7 w-7 rounded-full flex items-center justify-center ${stat.tone}`}>
              <BellRing className="h-3.5 w-3.5" />
            </div>
            <p className="text-xl font-semibold tracking-tight text-neutral-950 mt-3">
              {stat.value}
            </p>
            <p className="text-[10px] text-neutral-400">{stat.label}</p>
          </div>
        ))}
      </section>

      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setTab('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
            tab === 'all'
              ? 'bg-neutral-950 text-white shadow-2xs'
              : 'bg-white border border-black/[0.05] text-neutral-600 hover:text-neutral-950'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setTab('unread')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
            tab === 'unread'
              ? 'bg-neutral-950 text-white shadow-2xs'
              : 'bg-white border border-black/[0.05] text-neutral-600 hover:text-neutral-950'
          }`}
        >
          Unread ({unreadNotificationsCount})
        </button>
      </div>

      <div className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial overflow-hidden">
        {displayed.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <BellRing className="h-6 w-6 text-neutral-300 mx-auto" />
            <p className="text-sm font-medium text-neutral-900">No notifications here</p>
            <p className="text-xs text-neutral-500">
              New allocation and inventory events will appear in this inbox.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.04]">
            {displayed.map((notification) => {
              const iconConfig = getIcon(notification);
              const Icon = iconConfig.icon;

              return (
                <div
                  key={notification.id}
                  className={`p-4 sm:p-5 flex items-start gap-3.5 transition hover:bg-neutral-50/70 ${
                    !notification.read ? 'bg-neutral-50/40' : ''
                  }`}
                >
                  <div
                    className={`h-9 w-9 rounded-full border flex items-center justify-center shrink-0 ${iconConfig.className}`}
                  >
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-xs ${
                          !notification.read
                            ? 'font-semibold text-neutral-950'
                            : 'font-medium text-neutral-800'
                        }`}
                      >
                        {notification.title}
                      </h3>
                      {!notification.read && (
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                      )}
                      <span className="text-[10px] text-neutral-400 ml-auto">
                        {notification.timestamp}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-500 leading-relaxed mt-1">
                      {notification.message}
                    </p>

                    <div className="flex items-center gap-2 mt-2">
                      {notification.targetPage && (
                        <button
                          onClick={() => handleOpen(notification)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-600 hover:text-neutral-950 transition"
                        >
                          Open {notification.targetPage}
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      )}
                      {!notification.read && (
                        <button
                          onClick={() => markNotificationAsRead(notification.id)}
                          className="text-[10px] font-medium text-neutral-400 hover:text-neutral-700 transition"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-neutral-50 border border-black/[0.04] p-4 flex items-start gap-3">
        <Info className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-neutral-500 leading-relaxed">
          Notifications are generated from request and inventory activity and stored in this
          browser. Clearing them does not delete requests, allocations, or inventory records.
        </p>
      </div>
    </div>
  );
}
