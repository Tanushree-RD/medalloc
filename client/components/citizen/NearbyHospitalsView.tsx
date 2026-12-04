'use client';

import React, { useState } from 'react';
import {
  Ambulance,
  BedDouble,
  Building2,
  Clock,
  Droplet,
  MapPin,
  Navigation,
  Phone,
  Search,
  Star,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';
import { DOCTOR_DIRECTORY, MANGALORE_DOCTORS } from '@/lib/doctors';
import { formatCompactCount } from '@/lib/format';
import { HospitalStatus } from '@/lib/types';

const UNIQUE_CONSULTANTS = new Set(MANGALORE_DOCTORS.map((doctor) => doctor.name)).size;

export function NearbyHospitalsView() {
  const { hospitals, globalSearchQuery } = useMedAlloc();
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | HospitalStatus>('All');

  const effectiveSearch = localSearch || globalSearchQuery;

  const filteredHospitals = [...hospitals]
    .filter((hospital) => {
      const matchesSearch =
        !effectiveSearch ||
        hospital.name.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
        hospital.location.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
        hospital.type.toLowerCase().includes(effectiveSearch.toLowerCase());

      const matchesStatus = statusFilter === 'All' || hospital.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const getStatusStyle = (status: HospitalStatus) => {
    if (status === 'Available' || status === 'Operational') {
      return 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'Low Stock') {
      return 'bg-rose-50 text-rose-700';
    }
    return 'bg-amber-50 text-amber-700';
  };

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950">
            Nearby Hospitals
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-1 max-w-2xl leading-relaxed">
            Explore emergency facilities across Mangaluru. Compare live capacity, blood reserves,
            specialist cover, and patient ratings before you travel.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] text-[11px] text-neutral-500 shadow-editorial-sm self-start sm:self-auto">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-breathing-dot" />
          {hospitals.length} hubs online
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Available', 'Busy', 'Low Stock'] as Array<'All' | HospitalStatus>).map(
            (status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                  statusFilter === status
                    ? 'bg-neutral-950 text-white shadow-2xs'
                    : 'bg-white border border-black/[0.05] text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {status}
              </button>
            )
          )}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
          <input
            type="text"
            value={localSearch}
            onChange={(event) => setLocalSearch(event.target.value)}
            placeholder="Search hospitals or areas..."
            className="w-full h-9 pl-9 pr-3 rounded-full bg-white border border-black/[0.06] text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 transition"
          />
        </div>
      </div>

      {filteredHospitals.length === 0 ? (
        <div className="rounded-3xl bg-white border border-dashed border-black/[0.08] p-12 text-center space-y-2">
          <Building2 className="h-6 w-6 text-neutral-300 mx-auto" />
          <p className="text-sm font-medium text-neutral-900">No hospitals match that search</p>
          <p className="text-xs text-neutral-500">Try a different area or clear the status filter.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filteredHospitals.map((hospital) => {
            const totalBlood = Object.values(hospital.bloodAvailability).reduce(
              (total, units) => total + units,
              0
            );
            const icuPercent = Math.round(
              ((hospital.icuBeds.total - hospital.icuBeds.available) /
                (hospital.icuBeds.total || 1)) *
                100
            );

            return (
              <div
                key={hospital.id}
                className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial hover:shadow-editorial-hover transition-all duration-200 p-5 sm:p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold tracking-tight text-neutral-950">
                        {hospital.name}
                      </h2>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${getStatusStyle(
                          hospital.status
                        )}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            hospital.status === 'Available'
                              ? 'bg-emerald-500'
                              : hospital.status === 'Low Stock'
                              ? 'bg-rose-500'
                              : 'bg-amber-500'
                          }`}
                        />
                        {hospital.status}
                      </span>
                      {hospital.open24x7 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-medium">
                          <Clock className="h-2.5 w-2.5" />
                          24/7
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {hospital.rating?.toFixed(1)}
                      </span>
                      <span className="text-neutral-400">
                        ({formatCompactCount(hospital.reviewCount ?? 0)} reviews)
                      </span>
                      <span className="text-neutral-300">·</span>
                      <span className="text-neutral-500">{hospital.type}</span>
                    </div>

                    <p className="text-[11px] text-neutral-400 mt-1 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {hospital.location}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-[11px] font-medium text-neutral-700">
                      <Navigation className="h-3 w-3" />
                      {hospital.distanceKm} km
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-neutral-500 leading-relaxed">
                  {hospital.description}
                </p>

                {hospital.specialties && hospital.specialties.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {hospital.specialties.slice(0, 4).map((specialty) => (
                      <span
                        key={specialty}
                        className="inline-flex items-center px-2 py-0.5 rounded-full bg-neutral-100 text-[10px] font-medium text-neutral-600"
                      >
                        {specialty}
                      </span>
                    ))}
                    {hospital.specialties.length > 4 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-neutral-50 border border-black/[0.04] text-[10px] font-medium text-neutral-400">
                        +{hospital.specialties.length - 4} more
                      </span>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-neutral-500 inline-flex items-center gap-1">
                      <BedDouble className="h-3 w-3 text-neutral-400" />
                      ICU capacity
                    </span>
                    <span className="font-medium text-neutral-800">
                      {hospital.icuBeds.available} of {hospital.icuBeds.total} available
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        icuPercent > 80 ? 'bg-rose-500' : 'bg-neutral-900'
                      }`}
                      style={{ width: `${icuPercent}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-neutral-50 border border-black/[0.03] px-3 py-2.5">
                    <Droplet className="h-3.5 w-3.5 text-rose-500 mb-1" />
                    <p className="text-sm font-semibold text-neutral-950">{totalBlood}</p>
                    <p className="text-[9px] text-neutral-400">Blood units</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 border border-black/[0.03] px-3 py-2.5">
                    <UserRound className="h-3.5 w-3.5 text-blue-500 mb-1" />
                    <p className="text-sm font-semibold text-neutral-950">
                      {hospital.doctorsAvailable}
                    </p>
                    <p className="text-[9px] text-neutral-400">Doctors on duty</p>
                  </div>
                  <div className="rounded-xl bg-neutral-50 border border-black/[0.03] px-3 py-2.5">
                    <Ambulance className="h-3.5 w-3.5 text-emerald-600 mb-1" />
                    <p className="text-sm font-semibold text-neutral-950">
                      {hospital.ambulances?.available ?? 0}
                    </p>
                    <p className="text-[9px] text-neutral-400">Ambulances</p>
                  </div>
                </div>

                {hospital.doctors && hospital.doctors.length > 0 && (
                  <div className="rounded-2xl bg-neutral-50/70 border border-black/[0.03] px-3.5 py-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                        Consultant panel
                      </span>
                      <span className="text-[9px] text-neutral-400">
                        {hospital.doctors.length} listed
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {hospital.doctors.slice(0, 3).map((doctor) => (
                        <div
                          key={doctor.id}
                          className="flex items-center justify-between gap-3 text-[11px]"
                        >
                          <span className="font-medium text-neutral-800 truncate">
                            {doctor.name}
                          </span>
                          <span className="text-neutral-400 truncate text-right">
                            {doctor.specialty}
                          </span>
                        </div>
                      ))}
                    </div>
                    {hospital.doctors.length > 3 && (
                      <p className="text-[10px] text-neutral-400">
                        +{hospital.doctors.length - 3} more consultants on the specialist panel
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${hospital.latitude ?? ''},${hospital.longitude ?? ''}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 h-9 flex-1 rounded-full bg-neutral-950 hover:bg-neutral-800 text-white text-[11px] font-medium transition"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Directions
                  </a>
                  <a
                    href="tel:108"
                    className="inline-flex items-center justify-center gap-1.5 h-9 flex-1 rounded-full bg-white hover:bg-neutral-50 text-neutral-900 border border-black/[0.08] text-[11px] font-medium transition"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Emergency desk
                  </a>
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 pt-1 border-t border-black/[0.03]">
                  <Stethoscope className="h-3 w-3" />
                  {hospital.contact}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-neutral-950">
              Specialist directory
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Well-known consultants across the Mangaluru network, grouped by specialty.
            </p>
          </div>
          <span className="text-[11px] text-neutral-400 self-start sm:self-auto">
            {UNIQUE_CONSULTANTS} consultants listed
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {DOCTOR_DIRECTORY.map((entry) => (
            <div
              key={entry.group}
              className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial-sm p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
                  {entry.group}
                </h3>
                <span className="text-[10px] text-neutral-400">
                  {entry.doctors.length} consultants
                </span>
              </div>

              <div className="space-y-2.5">
                {entry.doctors.map((doctor) => (
                  <div
                    key={`${entry.group}-${doctor.id}`}
                    className="flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-neutral-900 truncate">
                        {doctor.name}
                      </p>
                      <p className="text-[10px] text-neutral-400 truncate">{doctor.specialty}</p>
                    </div>
                    <span className="shrink-0 max-w-[150px] truncate text-[9px] font-medium text-neutral-500 bg-neutral-100 px-2 py-1 rounded-full">
                      {doctor.hospitalName}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
