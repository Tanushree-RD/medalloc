'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  BadgeCheck,
  CheckCircle2,
  Droplet,
  LogOut,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useMedAlloc } from '@/context/MedAllocContext';
import { ROLE_LABELS } from '@/lib/auth';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function CitizenProfileView() {
  const router = useRouter();
  const { user, updateProfile, logout } = useAuth();
  const { myRequests } = useMedAlloc();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || '');
  const [bloodGroup, setBloodGroup] = useState(user?.bloodGroup || '');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const completedCount = myRequests.filter((request) => request.status === 'Completed').length;
  const activeCount = myRequests.filter(
    (request) =>
      request.status === 'Pending' ||
      request.status === 'Processing' ||
      request.status === 'Allocated'
  ).length;

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Your name cannot be empty.');
      return;
    }
    if (!phone.trim()) {
      setError('Add a contact number so hospital staff can reach you.');
      return;
    }

    updateProfile({
      name: name.trim(),
      phone: phone.trim(),
      city: city.trim(),
      bloodGroup,
    });
    setError(null);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <div className="space-y-8 pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950">
          Profile
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-1 max-w-2xl leading-relaxed">
          Manage the identity and contact details attached to your emergency requests. Changes are
          saved in this browser.
        </p>
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-6 lg:gap-8 items-start">
        <div className="space-y-6">
          {/* Identity card */}
          <div className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial overflow-hidden">
            <div className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-5 border-b border-black/[0.04]">
              <div className="h-16 w-16 rounded-2xl bg-neutral-950 text-white flex items-center justify-center text-xl font-semibold tracking-tight shrink-0">
                {user?.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-semibold tracking-tight text-neutral-950">
                    {user?.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-medium">
                    <BadgeCheck className="h-3 w-3" />
                    Verified citizen
                  </span>
                </div>
                <p className="text-xs text-neutral-500 mt-1">
                  {user ? ROLE_LABELS[user.role] : 'Citizen'} · Account ID {user?.id}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[11px] text-neutral-400">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3 w-3" />
                    {user?.email}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {user?.city}
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
                  Contact details
                </h3>
                {saved && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Saved
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="profileName" className="text-[11px] font-medium text-neutral-600">
                    Full name
                  </label>
                  <div className="relative">
                    <UserRound className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
                    <input
                      id="profileName"
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-black/[0.08] text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-950/10 focus:border-neutral-950 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profilePhone" className="text-[11px] font-medium text-neutral-600">
                    Phone number
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
                    <input
                      id="profilePhone"
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-black/[0.08] text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-950/10 focus:border-neutral-950 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="profileCity" className="text-[11px] font-medium text-neutral-600">
                    Location
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
                    <input
                      id="profileCity"
                      type="text"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-black/[0.08] text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-950/10 focus:border-neutral-950 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <span className="text-[11px] font-medium text-neutral-600">Blood group</span>
                  <div className="flex flex-wrap gap-1.5">
                    {BLOOD_GROUPS.map((group) => (
                      <button
                        key={group}
                        type="button"
                        onClick={() => setBloodGroup(group)}
                        className={`h-8 px-3 rounded-full text-xs font-medium border transition ${
                          bloodGroup === group
                            ? 'bg-neutral-950 text-white border-neutral-950'
                            : 'bg-white text-neutral-600 border-black/[0.08] hover:border-black/[0.18]'
                        }`}
                      >
                        {group}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[11px] font-medium text-neutral-600">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-300 pointer-events-none" />
                    <input
                      type="email"
                      value={user?.email || ''}
                      readOnly
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-neutral-50 border border-black/[0.05] text-sm text-neutral-500 cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[10px] text-neutral-400">
                    Email is linked to this account. Sign in with another authorized account to
                    switch profiles.
                  </p>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setName(user?.name || '');
                    setPhone(user?.phone || '');
                    setCity(user?.city || '');
                    setBloodGroup(user?.bloodGroup || '');
                    setError(null);
                    setSaved(false);
                  }}
                  className="h-9 px-4 rounded-full bg-white border border-black/[0.08] text-xs font-medium text-neutral-600 hover:text-neutral-950 transition"
                >
                  Reset
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium transition"
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>

          {/* Emergency preferences */}
          <div className="rounded-2xl bg-white border border-black/[0.05] shadow-editorial-sm p-5 flex items-start gap-3">
            <div className="h-9 w-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Droplet className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
                Emergency medical profile
              </h3>
              <p className="text-[11px] text-neutral-500 leading-relaxed mt-1">
                Your blood group helps hospital staff anticipate transfusion needs. It is stored in
                this browser and shared only with the hospital team handling your request.
              </p>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white border border-black/[0.05] shadow-editorial p-5 space-y-4">
            <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
              Account activity
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-neutral-50 border border-black/[0.03] p-3">
                <Activity className="h-3.5 w-3.5 text-amber-600 mb-1.5" />
                <p className="text-lg font-semibold tracking-tight text-neutral-950">
                  {activeCount}
                </p>
                <p className="text-[9px] text-neutral-400">Active requests</p>
              </div>
              <div className="rounded-xl bg-neutral-50 border border-black/[0.03] p-3">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mb-1.5" />
                <p className="text-lg font-semibold tracking-tight text-neutral-950">
                  {completedCount}
                </p>
                <p className="text-[9px] text-neutral-400">Completed</p>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-black/[0.04]">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-500">Account type</span>
                <span className="font-medium text-neutral-900">Citizen / Patient</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-500">Session</span>
                <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Active
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-500">Storage</span>
                <span className="font-medium text-neutral-900">Local browser</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-black/[0.05] shadow-editorial p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-neutral-400" />
              <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
                Privacy & session
              </h3>
            </div>
            <p className="text-[11px] text-neutral-500 leading-relaxed">
              Your session is remembered on this browser. Signing out removes the session but keeps
              your locally stored requests.
            </p>
            <button
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 h-9 w-full rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>

          <div className="rounded-2xl bg-neutral-950 text-white p-5 space-y-2">
            <h3 className="text-sm font-semibold tracking-tight">Need urgent help?</h3>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Call 108 for an ambulance or 104 for health guidance. Do not wait for an online
              request in a life-threatening situation.
            </p>
            <a
              href="tel:108"
              className="inline-flex items-center justify-center gap-1.5 h-9 w-full rounded-full bg-white text-neutral-950 text-xs font-medium hover:bg-neutral-100 transition mt-1"
            >
              <Phone className="h-3.5 w-3.5" />
              Call 108
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
