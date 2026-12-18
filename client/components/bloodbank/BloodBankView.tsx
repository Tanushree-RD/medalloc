'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Droplet,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';
import {
  BLOOD_COMPONENTS,
  BLOOD_GROUPS,
  getCompatibleDonors,
} from '@/lib/bloodCompatibility';
import { getPriorityBadgeClass, getStatusBadgeClass, STATUS_LABELS } from '@/lib/status';

export function BloodBankView({ initialTab = 'inventory' }: { initialTab?: 'inventory' | 'compatibility' }) {
  const {
    hospitals,
    requests,
    updateBloodComponents,
    allocateRequest,
    openProcessModalWithData,
  } = useMedAlloc();

  const [activeTab, setActiveTab] = useState<'inventory' | 'compatibility'>(initialTab);
  const [selectedHospitalId, setSelectedHospitalId] = useState<number>(hospitals[0]?.id || 1);
  const [recipientGroup, setRecipientGroup] = useState<string>('A+');
  const [componentFilter, setComponentFilter] = useState<string>('Whole Blood');
  const [minQty, setMinQty] = useState<number>(1);
  const [search, setSearch] = useState('');

  const selectedHospital = hospitals.find((h) => h.id === selectedHospitalId) || hospitals[0];

  const bloodRequests = requests.filter(
    (r) =>
      r.resourceType === 'Blood Products' &&
      (r.status === 'Pending' || r.status === 'Processing' || r.allocationStatus === 'Queued')
  );

  const compatibleGroups = getCompatibleDonors(recipientGroup, componentFilter);

  const compatibleMatches = hospitals
    .map((h) => {
      const options = compatibleGroups
        .map((grp, rank) => {
          const compStock =
            h.bloodComponents?.[grp]?.[componentFilter] ?? h.bloodAvailability[grp] ?? 0;
          return { group: grp, units: compStock, isExact: rank === 0 };
        })
        .filter((o) => o.units >= minQty);
      return { hospital: h, options };
    })
    .filter(
      (entry) =>
        entry.options.length > 0 &&
        (!search ||
          entry.hospital.name.toLowerCase().includes(search.toLowerCase()) ||
          entry.hospital.location.toLowerCase().includes(search.toLowerCase()))
    );

  const totalUnitsAllBanks = hospitals.reduce(
    (sum, h) => sum + Object.values(h.bloodAvailability || {}).reduce((a, b) => a + b, 0),
    0
  );

  const handleAdjustComponent = (group: string, component: string, delta: number) => {
    if (!selectedHospital) return;
    const current = selectedHospital.bloodComponents?.[group] || {
      'Whole Blood': Math.round((selectedHospital.bloodAvailability[group] || 0) * 0.35),
      'Packed RBC': Math.round((selectedHospital.bloodAvailability[group] || 0) * 0.35),
      Platelets: Math.round((selectedHospital.bloodAvailability[group] || 0) * 0.15),
      Plasma: Math.round((selectedHospital.bloodAvailability[group] || 0) * 0.15),
    };
    const nextVal = Math.max(0, (current[component] || 0) + delta);
    updateBloodComponents(selectedHospital.id, group, {
      ...current,
      [component]: nextVal,
    });
  };

  return (
    <div className="space-y-8 pb-16 animate-rise">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-600">
            <Droplet className="h-3.5 w-3.5" />
            Blood Bank Network
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Blood Component & Compatibility Desk
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage Whole Blood, Packed RBC, Platelets, and Plasma across {hospitals.length} Mangaluru hubs ({totalUnitsAllBanks} units total).
          </p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/70 self-start">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'inventory'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Component Stock
          </button>
          <button
            onClick={() => setActiveTab('compatibility')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'compatibility'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Compatibility Search
          </button>
        </div>
      </div>

      {activeTab === 'inventory' ? (
        <div className="grid xl:grid-cols-[1fr_340px] gap-6 items-start">
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200/70 p-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700">Select Blood Bank Hub</span>
              <select
                value={selectedHospitalId}
                onChange={(e) => setSelectedHospitalId(Number(e.target.value))}
                className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 bg-white"
              >
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} ({h.location})
                  </option>
                ))}
              </select>
            </div>

            {selectedHospital && (
              <div className="bg-white rounded-2xl border border-slate-200/70 shadow-editorial-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-950">{selectedHospital.name}</h2>
                    <p className="text-[11px] text-slate-400">
                      Adjust individual blood components; total blood group stock updates in real time.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
                    {Object.values(selectedHospital.bloodAvailability).reduce((a, b) => a + b, 0)} units
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Group</th>
                        <th className="px-4 py-3">Total</th>
                        {BLOOD_COMPONENTS.map((comp) => (
                          <th key={comp} className="px-4 py-3">
                            {comp}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {BLOOD_GROUPS.map((group) => {
                        const total = selectedHospital.bloodAvailability[group] || 0;
                        const compMap = selectedHospital.bloodComponents?.[group] || {
                          'Whole Blood': Math.round(total * 0.35),
                          'Packed RBC': Math.round(total * 0.35),
                          Platelets: Math.round(total * 0.15),
                          Plasma: Math.round(total * 0.15),
                        };

                        return (
                          <tr key={group} className="hover:bg-slate-50/50">
                            <td className="px-4 py-3 font-semibold text-slate-900">{group}</td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  total <= 6
                                    ? 'bg-rose-50 text-rose-700'
                                    : total <= 12
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {total} u
                              </span>
                            </td>
                            {BLOOD_COMPONENTS.map((comp) => (
                              <td key={comp} className="px-4 py-3">
                                <div className="inline-flex items-center gap-1.5 bg-slate-100 rounded-lg px-1.5 py-1">
                                  <button
                                    onClick={() => handleAdjustComponent(group, comp, -1)}
                                    className="p-0.5 rounded hover:bg-white text-slate-600"
                                    aria-label={`Decrease ${group} ${comp}`}
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="w-6 text-center font-mono font-medium text-slate-900">
                                    {compMap[comp] ?? 0}
                                  </span>
                                  <button
                                    onClick={() => handleAdjustComponent(group, comp, 1)}
                                    className="p-0.5 rounded hover:bg-white text-slate-600"
                                    aria-label={`Increase ${group} ${comp}`}
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Pending blood requests queue */}
          <div className="bg-white rounded-2xl border border-slate-200/70 shadow-editorial-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-950">Incoming Blood Requests</h2>
              <span className="text-[11px] font-mono bg-rose-50 text-rose-700 px-2 py-0.5 rounded-full">
                {bloodRequests.length} open
              </span>
            </div>

            {bloodRequests.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                All blood requests are currently allocated.
              </p>
            ) : (
              <div className="space-y-3">
                {bloodRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-slate-200/70 p-3.5 space-y-2.5 bg-slate-50/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{req.patientName}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${getPriorityBadgeClass(
                          req.priority
                        )}`}
                      >
                        {req.priority}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">{req.resource}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${getStatusBadgeClass(
                          req.status
                        )}`}
                      >
                        {req.allocationStatus === 'Queued' ? 'Queued (Out of stock)' : STATUS_LABELS[req.status]}
                      </span>
                      <button
                        onClick={() => {
                          const res = allocateRequest(req.id);
                          if (res) openProcessModalWithData(res);
                        }}
                        className="inline-flex items-center gap-1 h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Match
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/70 p-5 space-y-4">
            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Recipient Blood Group
                </label>
                <select
                  value={recipientGroup}
                  onChange={(e) => setRecipientGroup(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  {BLOOD_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Component Type
                </label>
                <select
                  value={componentFilter}
                  onChange={(e) => setComponentFilter(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  {BLOOD_COMPONENTS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Minimum Units Needed
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={minQty}
                  onChange={(e) => setMinQty(Math.max(1, Number(e.target.value)))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Filter Hub
                </label>
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Hospital or area..."
                    className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Compatible donors for {recipientGroup} ({componentFilter}):
              </span>
              {compatibleGroups.map((g, idx) => (
                <span
                  key={g}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    idx === 0
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {g} {idx === 0 ? '(Exact)' : '(Compatible)'}
                </span>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {compatibleMatches.length === 0 ? (
              <div className="md:col-span-2 bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-2">
                <AlertTriangle className="h-6 w-6 text-amber-500 mx-auto" />
                <p className="text-sm font-medium text-slate-900">
                  No hub meets {minQty}+ units of compatible {componentFilter}
                </p>
              </div>
            ) : (
              compatibleMatches.map(({ hospital, options }) => (
                <div
                  key={hospital.id}
                  className="bg-white rounded-2xl border border-slate-200/70 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-950">{hospital.name}</h3>
                      <p className="text-[11px] text-slate-400">{hospital.location}</p>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      {hospital.distanceKm} km
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {options.map((opt) => (
                      <div
                        key={opt.group}
                        className={`px-3 py-1.5 rounded-xl border text-xs ${
                          opt.isExact
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="font-semibold">{opt.group}</span> · {opt.units} u
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
