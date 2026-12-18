'use client';

import React from 'react';
import { BellRing, Check, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useMedAlloc } from '@/context/MedAllocContext';

export function CitizenNotificationsView() {
  const { user } = useAuth();
  const { notifications, markNotificationAsRead, markAllNotificationsAsRead } = useMedAlloc();

  const citizenNotifications = notifications.filter(
    (n) =>
      !n.audience ||
      n.audience.includes('citizen') ||
      (n.citizenId && n.citizenId === user?.id) ||
      n.type === 'allocation_completed'
  );

  return (
    <div className="space-y-6 pb-16 animate-rise">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Emergency Alerts & Updates
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time dispatch confirmations and status updates for your emergency requests.
          </p>
        </div>

        {citizenNotifications.some((n) => !n.read) && (
          <button
            onClick={markAllNotificationsAsRead}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Check className="h-3.5 w-3.5" />
            Mark all read
          </button>
        )}
      </div>

      <div className="rounded-2xl bg-white border border-slate-200/70 shadow-editorial-sm divide-y divide-slate-100">
        {citizenNotifications.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <BellRing className="h-6 w-6 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-900">No alerts yet</p>
            <p className="text-xs text-slate-500">
              Updates will appear here as soon as hospitals accept or assign your request.
            </p>
          </div>
        ) : (
          citizenNotifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationAsRead(n.id)}
              className={`p-4 sm:p-5 flex items-start gap-3.5 cursor-pointer hover:bg-slate-50/70 transition ${
                !n.read ? 'bg-emerald-50/25' : ''
              }`}
            >
              <div className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                {n.severity === 'critical' || n.severity === 'warning' ? (
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                ) : n.type === 'allocation_completed' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Info className="h-4 w-4 text-blue-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-950">{n.title}</p>
                  <span className="text-[10px] text-slate-400 shrink-0">{n.timestamp}</span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
