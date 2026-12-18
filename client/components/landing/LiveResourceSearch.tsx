'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BedDouble,
  Droplet,
  HeartPulse,
  MapPin,
  Pill,
  Search,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { INITIAL_HOSPITALS } from '@/lib/initialData';
import { BLOOD_COMPONENTS, BLOOD_GROUPS, getCompatibleDonors } from '@/lib/bloodCompatibility';

type SearchResourceKind = 'Blood' | 'ICU Beds' | 'Medicines' | 'Oxygen' | 'Ventilators';

export function LiveResourceSearch() {
  const [resourceKind, setResourceKind] = useState<SearchResourceKind>('Blood');
  const [bloodGroup, setBloodGroup] = useState<string>('O-');
  const [bloodComponent, setBloodComponent] = useState<string>('Whole Blood');
  const [includeCompatible, setIncludeCompatible] = useState<boolean>(true);
  const [minQty, setMinQty] = useState<number>(1);
  const [query, setQuery] = useState<string>('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();

    return INITIAL_HOSPITALS.map((h) => {
      const estEta = Math.max(4, Math.round(h.distanceKm * 1.4));
      let available = 0;
      let detail = '';
      let isExact = true;

      if (resourceKind === 'Blood') {
        const donors = includeCompatible ? getCompatibleDonors(bloodGroup, bloodComponent) : [bloodGroup];
        for (let i = 0; i < donors.length; i++) {
          const grp = donors[i];
          const qty = h.bloodComponents?.[grp]?.[bloodComponent] ?? h.bloodAvailability[grp] ?? 0;
          if (qty >= minQty) {
            available = qty;
            isExact = i === 0;
            detail = isExact
              ? `${grp} ${bloodComponent}`
              : `${grp} ${bloodComponent} (Compatible for ${bloodGroup})`;
            break;
          }
        }
        if (available === 0) {
          available = h.bloodComponents?.[bloodGroup]?.[bloodComponent] ?? h.bloodAvailability[bloodGroup] ?? 0;
          detail = `${bloodGroup} ${bloodComponent}`;
        }
      } else if (resourceKind === 'ICU Beds') {
        available = h.icuBeds.available;
        detail = `${h.icuBeds.available} / ${h.icuBeds.total} ICU beds free`;
      } else if (resourceKind === 'Medicines') {
        const matchedMed =
          h.medicines.find((m) => !q || m.name.toLowerCase().includes(q)) || h.medicines[0];
        available = matchedMed ? matchedMed.stock : 0;
        detail = matchedMed ? `${matchedMed.name} (${matchedMed.unit})` : 'Emergency meds';
      } else if (resourceKind === 'Oxygen') {
        const oxy = h.medicines.find((m) => m.name.toLowerCase().includes('oxygen'));
        available = oxy?.stock ?? 0;
        detail = 'Medical Oxygen 50L cylinders';
      } else {
        available = Math.max(8, Math.round(h.icuBeds.total * 0.35));
        detail = 'Mechanical Ventilators';
      }

      const ratio = Math.min(1, available / (resourceKind === 'Medicines' ? 400 : 30));
      const minCostScore = Number((estEta + 10 * (1 - ratio) + (isExact ? 0 : 2.5)).toFixed(1));

      return {
        hospital: h,
        available,
        detail,
        estEta,
        minCostScore,
        meetsQty: available >= minQty,
        isExact,
      };
    })
      .filter(
        (r) =>
          !q ||
          r.hospital.name.toLowerCase().includes(q) ||
          r.hospital.location.toLowerCase().includes(q) ||
          r.detail.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (a.meetsQty !== b.meetsQty) return a.meetsQty ? -1 : 1;
        return a.minCostScore - b.minCostScore;
      });
  }, [resourceKind, bloodGroup, bloodComponent, includeCompatible, minQty, query]);

  return (
    <section id="live-search" className="max-w-7xl mx-auto px-6 lg:px-8 pt-4 pb-12">
      <div className="rounded-3xl bg-[#fcf9f5]/85 backdrop-blur-md border border-stone-900/75 shadow-editorial-float p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-700">
              <span className="h-2 w-2 rounded-full bg-emerald-600 animate-breathing-dot" />
              Live Resource Search · Home Screen
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-stone-950 mt-1">
              Check real-time blood, ICU beds &amp; medicine availability across Mangaluru
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'Blood', icon: Droplet, pill: 'bg-[#edb9c4]' },
                { id: 'ICU Beds', icon: BedDouble, pill: 'bg-[#b7cbe3]' },
                { id: 'Medicines', icon: Pill, pill: 'bg-[#bed4a8]' },
                { id: 'Oxygen', icon: HeartPulse, pill: 'bg-[#efc19c]' },
                { id: 'Ventilators', icon: Wind, pill: 'bg-[#c7bfe3]' },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = resourceKind === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setResourceKind(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? `${item.pill} border-stone-900 text-stone-950 shadow-xs`
                      : 'bg-white/75 border-stone-900/25 text-stone-700 hover:bg-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.id}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Blood Compatibility Controls */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search hospital, area (e.g. Pumpwell, Kankanady), or medicine..."
              className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {resourceKind === 'Blood' && (
            <>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 bg-white"
              >
                {BLOOD_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    Blood Group: {g}
                  </option>
                ))}
              </select>
              <select
                value={bloodComponent}
                onChange={(e) => setBloodComponent(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 bg-white"
              >
                {BLOOD_COMPONENTS.map((c) => (
                  <option key={c} value={c}>
                    Component: {c}
                  </option>
                ))}
              </select>
            </>
          )}

          {resourceKind !== 'Blood' && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500 shrink-0">Min Qty:</label>
              <input
                type="number"
                min={1}
                max={50}
                value={minQty}
                onChange={(e) => setMinQty(Math.max(1, Number(e.target.value)))}
                className="w-24 h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold"
              />
            </div>
          )}
        </div>

        {resourceKind === 'Blood' && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50 rounded-xl px-4 py-2.5">
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includeCompatible}
                onChange={(e) => setIncludeCompatible(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-600"
              />
              <span>Include clinically compatible donors ({getCompatibleDonors(bloodGroup, bloodComponent).join(', ')})</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Units needed:</span>
              <input
                type="number"
                min={1}
                max={20}
                value={minQty}
                onChange={(e) => setMinQty(Math.max(1, Number(e.target.value)))}
                className="w-16 h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
              />
            </div>
          </div>
        )}

        {/* Live Ranked Matches */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {results.slice(0, 6).map((item, idx) => (
            <div
              key={item.hospital.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                idx === 0 && item.meetsQty
                  ? 'border-stone-900 bg-[#bed4a8]/30'
                  : 'border-stone-900/25 bg-white/75'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-950 leading-snug">
                    {item.hospital.shortName || item.hospital.name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full border border-stone-900/25 text-[10px] font-semibold shrink-0 ${
                      item.meetsQty
                        ? 'bg-[#bed4a8]/80 text-stone-950'
                        : 'bg-[#edb9c4]/80 text-stone-950'
                    }`}
                  >
                    {item.available} avail
                  </span>
                </div>
                <p className="text-[11px] text-stone-600 flex items-center gap-1">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {item.hospital.location} · ~{item.estEta} mins
                </p>
                <p className="text-[11px] font-medium text-stone-800">{item.detail}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-900/15">
                <span className="text-[10px] font-medium text-stone-600 flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-stone-800" />
                  {item.meetsQty ? 'In stock · Ready' : 'Limited stock'}
                </span>
                <Link
                  href="/login?role=citizen"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-900 hover:underline"
                >
                  Request
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
