'use client';

import React, { useState } from 'react';
import { Droplet, MapPin, Search, ShieldCheck } from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';
import { BLOOD_COMPONENTS, BLOOD_GROUPS, getCompatibleDonors } from '@/lib/bloodCompatibility';

function getGroupStyle(units: number): string {
  if (units === 0) return 'bg-rose-50 text-rose-700 border-rose-100';
  if (units <= 10) return 'bg-amber-50 text-amber-700 border-amber-100';
  return 'bg-white text-slate-900 border-black/[0.06]';
}

export function BloodBanksView() {
  const { hospitals, globalSearchQuery } = useMedAlloc();
  const [localSearch, setLocalSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('All');
  const [selectedComponent, setSelectedComponent] = useState<string>('All');
  const [showCompatible, setShowCompatible] = useState<boolean>(true);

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
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Available Blood Banks
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Live blood group reserves across the hospital network.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] text-[11px] text-slate-500 shadow-editorial-sm self-start sm:self-auto">
          <Droplet className="h-3.5 w-3.5 text-rose-500" />
          {totalUnits} units network-wide
        </div>
      </div>

      {/* Network totals */}
      <section className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-slate-950">
              Network blood reserve
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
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
                  ? 'bg-slate-950 border-slate-950 text-white'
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
      <div className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setSelectedGroup('All')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                selectedGroup === 'All'
                  ? 'bg-slate-950 text-white shadow-2xs'
                  : 'bg-white border border-black/[0.05] text-slate-600 hover:text-slate-950'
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
                    ? 'bg-slate-950 text-white shadow-2xs'
                    : 'bg-white border border-black/[0.05] text-slate-600 hover:text-slate-950'
                }`}
              >
                {group}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(event) => setLocalSearch(event.target.value)}
              placeholder="Search blood banks..."
              className="w-full h-9 pl-9 pr-3 rounded-full bg-white border border-black/[0.06] text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-950 transition"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-black/[0.05] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1">Component:</span>
            {(['All', ...BLOOD_COMPONENTS] as const).map((comp) => (
              <button
                key={comp}
                onClick={() => setSelectedComponent(comp)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                  selectedComponent === comp
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-950'
                }`}
              >
                {comp}
              </button>
            ))}
          </div>

          {selectedGroup !== 'All' && (
            <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showCompatible}
                onChange={(e) => setShowCompatible(e.target.checked)}
                className="h-3.5 w-3.5 accent-rose-600"
              />
              <span>
                Highlight compatible ({getCompatibleDonors(selectedGroup, selectedComponent === 'All' ? 'Whole Blood' : selectedComponent).join(', ')})
              </span>
            </label>
          )}
        </div>
      </div>

      {/* Hospital blood banks */}
      {filteredHospitals.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-black/[0.08] p-12 text-center space-y-2">
          <Droplet className="h-6 w-6 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-900">No blood banks match that search</p>
          <p className="text-xs text-slate-500">Try another hospital or city name.</p>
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
                    <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                      {hospital.name}
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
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
                    const units =
                      selectedComponent !== 'All' && hospital.bloodComponents?.[group]?.[selectedComponent] !== undefined
                        ? hospital.bloodComponents[group][selectedComponent]
                        : hospital.bloodAvailability[group] || 0;
                    const compatibleSet =
                      selectedGroup !== 'All' && showCompatible
                        ? getCompatibleDonors(selectedGroup, selectedComponent === 'All' ? 'Whole Blood' : selectedComponent)
                        : [];
                    const isSelected = selectedGroup === group;
                    const isCompatible = !isSelected && compatibleSet.includes(group);

                    return (
                      <div
                        key={group}
                        className={`rounded-xl border px-2 py-2.5 text-center transition ${
                          isSelected
                            ? 'border-slate-950 ring-1 ring-slate-950 bg-white'
                            : isCompatible
                            ? 'border-emerald-300 bg-emerald-50/40 text-emerald-900'
                            : getGroupStyle(units)
                        }`}
                      >
                        <span className="text-[10px] font-medium opacity-70 block">{group}</span>
                        <span className="text-sm font-semibold block mt-0.5">{units}</span>
                        <span className="text-[8px] opacity-60 block">
                          {isCompatible ? 'compat' : 'units'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-black/[0.03]">
                  <span>Last synced with inventory</span>
                  <span className="font-medium text-slate-500">{hospital.contact}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl bg-slate-50 border border-black/[0.04] p-4 flex items-start gap-3">
        <ShieldCheck className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Blood reserves are synchronised with hospital inventory. For an active transfusion
          request, contact the hospital blood bank or call 104 / 108 for emergency coordination.
        </p>
      </div>
    </div>
  );
}
