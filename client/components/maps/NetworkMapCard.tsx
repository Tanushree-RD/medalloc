'use client';

import React, { useMemo, useState } from 'react';
import { BedDouble, Droplet, MapPin, Navigation } from 'lucide-react';
import { Hospital } from '@/lib/types';
import { RouteMapCard } from './RouteMapCard';

interface NetworkMapCardProps {
  hospitals: Hospital[];
}

const ROAD_EDGES: Array<[number, number]> = [
  [1, 4],
  [1, 7],
  [1, 3],
  [1, 6],
  [2, 4],
  [2, 5],
  [2, 7],
  [2, 3],
  [3, 5],
  [4, 7],
  [4, 5],
  [4, 6],
  [5, 6],
  [6, 7],
];

export function NetworkMapCard({ hospitals }: NetworkMapCardProps) {
  const [originId, setOriginId] = useState<number>(hospitals[0]?.id || 1);
  const [destinationId, setDestinationId] = useState<number>(hospitals[3]?.id || hospitals[1]?.id || 1);

  const originHospital = hospitals.find((h) => h.id === originId) || hospitals[0];
  const destinationHospital = hospitals.find((h) => h.id === destinationId) || hospitals[1] || hospitals[0];

  const projected = useMemo(() => {
    const valid = hospitals.filter((h) => h.latitude !== undefined && h.longitude !== undefined);
    if (valid.length === 0) return new Map<number, { x: number; y: number }>();

    const lats = valid.map((h) => h.latitude as number);
    const lngs = valid.map((h) => h.longitude as number);
    const minLat = Math.min(...lats) - 0.012;
    const maxLat = Math.max(...lats) + 0.012;
    const minLng = Math.min(...lngs) - 0.012;
    const maxLng = Math.max(...lngs) + 0.012;

    const map = new Map<number, { x: number; y: number }>();
    valid.forEach((h) => {
      const x = 55 + (((h.longitude as number) - minLng) / Math.max(0.001, maxLng - minLng)) * 450;
      const y = 215 - (((h.latitude as number) - minLat) / Math.max(0.001, maxLat - minLat)) * 180;
      map.set(h.id, { x, y });
    });
    return map;
  }, [hospitals]);

  if (hospitals.length === 0) return null;

  const destBlood = destinationHospital
    ? Object.values(destinationHospital.bloodAvailability || {}).reduce((a, b) => a + b, 0)
    : 0;

  return (
    <section className="rounded-3xl bg-white border border-stone-900/75 shadow-editorial p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-600">
            <Navigation className="h-3.5 w-3.5" />
            Interactive Mangaluru Network Map
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-stone-950 mt-0.5">
            Hospital Corridors &amp; Live Road Routing
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-stone-500">From:</span>
            <select
              value={originId}
              onChange={(e) => setOriginId(Number(e.target.value))}
              className="h-8 px-2.5 rounded-full border border-stone-900/30 bg-[#fcf9f5] text-xs font-medium text-stone-900"
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.shortName || h.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-stone-500">To:</span>
            <select
              value={destinationId}
              onChange={(e) => setDestinationId(Number(e.target.value))}
              className="h-8 px-2.5 rounded-full border border-stone-900/30 bg-[#fcf9f5] text-xs font-medium text-stone-900"
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.shortName || h.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-5 items-stretch">
        {/* Interactive Network Graph Map */}
        <div className="rounded-2xl border border-stone-900/20 bg-[#faf7f2] p-3 flex flex-col justify-between">
          <svg viewBox="0 0 560 250" className="w-full h-64">
            <defs>
              <pattern id="net-grid" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(28,25,23,0.06)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="560" height="250" fill="url(#net-grid)" rx="14" />

            {/* Road edges */}
            {ROAD_EDGES.map(([aId, bId]) => {
              const a = projected.get(aId);
              const b = projected.get(bId);
              if (!a || !b) return null;
              const isSelectedPair =
                (aId === originId && bId === destinationId) ||
                (bId === originId && aId === destinationId);
              return (
                <line
                  key={`${aId}-${bId}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={isSelectedPair ? '#1c1917' : 'rgba(28,25,23,0.22)'}
                  strokeWidth={isSelectedPair ? 2.8 : 1.2}
                  strokeDasharray={isSelectedPair ? undefined : '4 4'}
                />
              );
            })}

            {/* Hospital nodes */}
            {hospitals.map((h) => {
              const pt = projected.get(h.id);
              if (!pt) return null;
              const isOrigin = h.id === originId;
              const isDest = h.id === destinationId;
              const fill = isOrigin
                ? '#b7cbe3'
                : isDest
                ? '#bed4a8'
                : h.status === 'Low Stock'
                ? '#edb9c4'
                : h.status === 'Busy'
                ? '#efc19c'
                : '#fcf9f5';

              return (
                <g
                  key={h.id}
                  onClick={() => setDestinationId(h.id)}
                  className="cursor-pointer"
                >
                  {(isOrigin || isDest) && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={16}
                      fill="none"
                      stroke="#1c1917"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={11}
                    fill={fill}
                    stroke="#1c1917"
                    strokeWidth="1.5"
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 3.5}
                    textAnchor="middle"
                    fill="#1c1917"
                    className="text-[10px] font-bold select-none"
                  >
                    {h.id}
                  </text>
                  <text
                    x={pt.x}
                    y={pt.y + 24}
                    textAnchor="middle"
                    fill="#1c1917"
                    className="text-[9.5px] font-semibold select-none"
                  >
                    {h.shortName || h.name}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-900/10 text-[10px] text-stone-600">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b7cbe3] border border-stone-900" />
                Origin
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#bed4a8] border border-stone-900" />
                Selected Destination
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-[#edb9c4] border border-stone-900" />
                Low Stock Hub
              </span>
            </div>
            <span>Click any hospital pin to route</span>
          </div>
        </div>

        {/* Selected Destination Route & Live Capacity */}
        <div className="space-y-3 flex flex-col justify-between">
          {destinationHospital && (
            <div className="rounded-2xl border border-stone-900/20 bg-[#fcf9f5] p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-stone-950">{destinationHospital.name}</p>
                <p className="text-[11px] text-stone-500 flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {destinationHospital.location}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#edb9c4]/70 border border-stone-900/20 font-semibold">
                  <Droplet className="h-3 w-3" />
                  {destBlood} u
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#b7cbe3]/70 border border-stone-900/20 font-semibold">
                  <BedDouble className="h-3 w-3" />
                  {destinationHospital.icuBeds.available} ICU
                </span>
              </div>
            </div>
          )}

          <RouteMapCard
            originHospital={originHospital}
            destinationHospital={destinationHospital}
            fallbackDistanceKm={
              originHospital && destinationHospital && originHospital.id !== destinationHospital.id
                ? Math.max(1, Math.round(Math.abs(destinationHospital.distanceKm - originHospital.distanceKm) * 10) / 10 || 3.2)
                : 0
            }
          />
        </div>
      </div>
    </section>
  );
}
