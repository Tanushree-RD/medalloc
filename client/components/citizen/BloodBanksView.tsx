'use client';

import React, { useState } from 'react';
import { Droplet, MapPin, Search, ShieldCheck } from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function getGroupStyle(units: number): string {
  if (units === 0) return 'bg-rose-50 text-rose-700 border-rose-100';
  if (units <= 10) return 'bg-amber-50 text-amber-700 border-amber-100';
  return 'bg-white text-neutral-900 border-black/[0.06]';
}

export function BloodBanksView() {
  const { hospitals, globalSearchQuery } = useMedAlloc();
  const [localSearch, setLocalSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('All');

  const effectiveSearch = localSearch || globalSearchQuery;

  const filteredHospitals = hospitals.filter((hospital) => {
    if (!effectiveSearch) return true;
    const query = effectiveSearch.toLowerCase();
    return (
      hospital.name.toLowerCase().includes(query) ||
      hospital.location.toLowerCase().includes(query) ||
      (hospital.shortName || '').toLowerCase().includes(query)
    );
  });

  const networkTotals = BLOOD_GROUPS.reduce<Record<string, number>>((totals, group) => {
    totals[group] = hospitals.reduce(
      (sum, hospital) => sum + (hospital.bloodAvailability[group] || 0),
      0
    );
    return totals;
  }, {});

  const totalUnits = Object.values(networkTotals).reduce((sum, units) => sum + units, 0);
  const lowGroups = BLOOD_GROUPS.filter((group) => networkTotals[group] <= 20);

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950">
            Available Blood Banks
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-1 max-w-2xl leading-relaxed">
            Live blood group reserves across the hospital network. Units update automatically when
            hospital staff allocate or restock inventory.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] text-[11px] text-neutral-500 shadow-editorial-sm self-start sm:self-auto">
          <Droplet className="h-3.5 w-3.5 text-rose-500" />
          {totalUnits} units network-wide
        </div>
      </div>

      {/* Network totals */}
      <section className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-neutral-950">
              Network blood reserve
            </h2>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Total units available by blood group
            </p>
          </div>
          {lowGroups.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full self-start sm:self-auto">
              <ShieldCheck className="h-3 w-3" />
              Low reserve: {lowGroups.join(', ')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {BLOOD_GROUPS.map((group) => (
            <button
              key={group}
              onClick={() =>
                setSelectedGroup((current) => (current === group ? 'All' : group))
              }
              className={`rounded-xl border px-2 py-3 text-center transition ${
                selectedGroup === group
                  ? 'bg-neutral-950 border-neutral-950 text-white'
                  : getGroupStyle(networkTotals[group])
              }`}
            >
              <span className="text-[10px] font-medium opacity-70 block">{group}</span>
              <span className="text-lg font-semibold tracking-tight block mt-0.5">
                {networkTotals[group]}
              </span>
              <span className="text-[9px] opacity-60 block">units</span>
            </button>
          ))}
        </div>
      </section>

      {/* Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSelectedGroup('All')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
              selectedGroup === 'All'
                ? 'bg-neutral-950 text-white shadow-2xs'
                : 'bg-white border border-black/[0.05] text-neutral-600 hover:text-neutral-950'
            }`}
          >
            All groups
          </button>
          {BLOOD_GROUPS.map((group) => (
            <button
              key={group}
              onClick={() => setSelectedGroup(group)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                selectedGroup === group
                  ? 'bg-neutral-950 text-white shadow-2xs'
                  : 'bg-white border border-black/[0.05] text-neutral-600 hover:text-neutral-950'
              }`}
            >
              {group}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
          <input
            type="text"
            value={localSearch}
            onChange={(event) => setLocalSearch(event.target.value)}
            placeholder="Search blood banks..."
            className="w-full h-9 pl-9 pr-3 rounded-full bg-white border border-black/[0.06] text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 transition"
          />
        </div>
      </div>

      {/* Hospital blood banks */}
      {filteredHospitals.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-black/[0.08] p-12 text-center space-y-2">
          <Droplet className="h-6 w-6 text-neutral-300 mx-auto" />
          <p className="text-sm font-medium text-neutral-900">No blood banks match that search</p>
          <p className="text-xs text-neutral-500">Try another hospital or city name.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filteredHospitals.map((hospital) => {
            const hospitalTotal = Object.values(hospital.bloodAvailability).reduce(
              (sum, units) => sum + units,
              0
            );

            return (
              <div
                key={hospital.id}
                className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold tracking-tight text-neutral-950">
                      {hospital.name}
                    </h2>
                    <p className="text-[11px] text-neutral-400 mt-1 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {hospital.location}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[11px] font-medium shrink-0">
                    <Droplet className="h-3 w-3" />
                    {hospitalTotal}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {BLOOD_GROUPS.map((group) => {
                    const units = hospital.bloodAvailability[group] || 0;
                    const isSelected = selectedGroup === group;

                    return (
                      <div
                        key={group}
                        className={`rounded-xl border px-2 py-2.5 text-center transition ${
                          isSelected
                            ? 'border-neutral-950 ring-1 ring-neutral-950 bg-white'
                            : getGroupStyle(units)
                        }`}
                      >
                        <span className="text-[10px] font-medium opacity-70 block">{group}</span>
                        <span className="text-sm font-semibold block mt-0.5">{units}</span>
                        <span className="text-[8px] opacity-60 block">units</span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-2 border-t border-black/[0.03]">
                  <span>Last synced with inventory</span>
                  <span className="font-medium text-neutral-500">{hospital.contact}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl bg-neutral-50 border border-black/[0.04] p-4 flex items-start gap-3">
        <ShieldCheck className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-neutral-500 leading-relaxed">
          Blood reserves are synchronised with hospital inventory. For an active transfusion
          request, contact the hospital blood bank or call 104 / 108 for emergency coordination.
        </p>
      </div>
    </div>
  );
}
