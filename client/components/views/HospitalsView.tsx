'use client';

import React, { useState } from 'react';
import {
  Clock,
  Navigation,
  Plus,
  Search,
  Star,
  Stethoscope,
  X,
} from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';
import { formatCompactCount } from '@/lib/format';
import { Hospital, HospitalStatus, RegisterHospitalInput } from '@/lib/types';
import { NetworkMapCard } from '@/components/maps/NetworkMapCard';
import { HospitalRegistrationForm } from '@/components/hospitals/HospitalRegistrationForm';

export function HospitalsView() {
  const {
    hospitals,
    inventory,
    allocationHistory,
    globalSearchQuery,
    registerHospital,
  } = useMedAlloc();

  const [selectedHospital, setSelectedHospital] = useState<Hospital | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  const [modalActiveTab, setModalActiveTab] = useState<
    'inventory' | 'allocations' | 'specialists'
  >('inventory');
  const [statusFilter, setStatusFilter] = useState<'All' | HospitalStatus>('All');
  const [localSearch, setLocalSearch] = useState('');

  const effectiveSearch = localSearch || globalSearchQuery;

  // Filter hospitals by search & status
  const filteredHospitals = hospitals.filter((hosp) => {
    const matchesSearch =
      !effectiveSearch ||
      hosp.name.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      hosp.location.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
      hosp.type.toLowerCase().includes(effectiveSearch.toLowerCase());

    const matchesStatus = statusFilter === 'All' || hosp.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Data for the selected hospital modal
  const selectedHospitalInventory = selectedHospital
    ? inventory.filter((item) => item.hospitalId === selectedHospital.id)
    : [];

  const selectedHospitalAllocations = selectedHospital
    ? allocationHistory.filter((item) => item.hospital === selectedHospital.name)
    : [];

  return (
    <div className="space-y-8 pb-16">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Hospital Network
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live capacity, specialists, and stock across Mangaluru.
          </p>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search hospitals..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/40 transition"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsRegisterModalOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 text-[#fcf9f5] text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Register Hospital</span>
          </button>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/70">
            {(['All', 'Available', 'Busy', 'Low Stock'] as Array<'All' | HospitalStatus>).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-slate-950 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Network Map */}
      {hospitals.length > 0 && <NetworkMapCard hospitals={hospitals} />}

      {/* Hospitals Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredHospitals.map((hospital) => {
          const totalBlood = Object.values(hospital.bloodAvailability || {}).reduce((a, b) => a + b, 0);
          const totalMedicines = Object.values(hospital.medicines || {}).reduce((a, b) => a + (typeof b === 'number' ? b : b.stock || 0), 0);
          const icuPercent = Math.round(
            ((hospital.icuBeds.total - hospital.icuBeds.available) / (hospital.icuBeds.total || 1)) * 100
          );

          return (
            <div
              key={hospital.id}
              className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/70 shadow-editorial-sm hover:shadow-editorial transition-all duration-200 flex flex-col justify-between space-y-5 group"
            >
              {/* Card Header */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-medium text-slate-400">
                      {hospital.type}
                    </span>
                    <h2 className="text-base font-semibold tracking-tight text-slate-950">
                      {hospital.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[11px]">
                      <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {hospital.rating?.toFixed(1)}
                      </span>
                      <span className="text-slate-400">
                        ({formatCompactCount(hospital.reviewCount ?? 0)} reviews)
                      </span>
                      {hospital.open24x7 && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-600">
                            <Clock className="h-3 w-3" />
                            Open 24/7
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      hospital.status === 'Available'
                        ? 'bg-emerald-50 text-emerald-700'
                        : hospital.status === 'Busy'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        hospital.status === 'Available'
                          ? 'bg-emerald-500'
                          : hospital.status === 'Busy'
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                    />
                    {hospital.status}
                  </span>
                </div>

                {/* Location & Transit Distance */}
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Navigation className="h-3.5 w-3.5 text-slate-400 stroke-[1.75]" />
                  <span>{hospital.location}</span>
                  <span>•</span>
                  <span className="font-mono text-slate-600 whitespace-nowrap">{hospital.distanceKm} km transit</span>
                </div>

                {hospital.description && (
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {hospital.description}
                  </p>
                )}

                {hospital.specialties && hospital.specialties.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {hospital.specialties.slice(0, 4).map((specialty) => (
                      <span
                        key={specialty}
                        className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-slate-600"
                      >
                        {specialty}
                      </span>
                    ))}
                    {hospital.specialties.length > 4 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-50 border border-black/[0.04] text-[10px] font-medium text-slate-400">
                        +{hospital.specialties.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* ICU Bed Capacity Gauge */}
              <div className="space-y-2 p-4 rounded-2xl bg-slate-50/70 border border-black/[0.03]">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">ICU Beds Capacity</span>
                  <span className="font-mono text-slate-900 font-semibold">
                    {hospital.icuBeds.available} / {hospital.icuBeds.total} open
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      icuPercent > 80 ? 'bg-rose-500' : 'bg-slate-900'
                    }`}
                    style={{ width: `${icuPercent}%` }}
                  />
                </div>
              </div>

              {/* Stockpile Overview */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black/[0.04] text-center">
                <div className="space-y-0.5">
                  <span className="text-[11px] text-slate-400 block">Blood</span>
                  <span className="text-sm font-semibold tracking-tight text-slate-900 font-mono">
                    {totalBlood}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] text-slate-400 block">Medicines</span>
                  <span className="text-sm font-semibold tracking-tight text-slate-900 font-mono">
                    {totalMedicines}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-[11px] text-slate-400 block">Ambulances</span>
                  <span className="text-sm font-semibold tracking-tight text-slate-900 font-mono">
                    {hospital.ambulances?.available ?? (typeof hospital.ambulances === 'number' ? hospital.ambulances : 4)}
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => setSelectedHospital(hospital)}
                className="w-full py-2.5 rounded-lg bg-slate-100 hover:bg-slate-950 hover:text-white text-xs font-semibold text-slate-800 transition-all duration-150 cursor-pointer"
              >
                View details
              </button>
            </div>
          );
        })}
      </div>

      {/* Hospital Detail Modal */}
      {selectedHospital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/30 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-editorial-float overflow-hidden space-y-5 p-6 sm:p-8 animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-medium text-slate-400">
                  {selectedHospital.type} · {selectedHospital.location}
                </span>
                <h2 className="text-xl font-semibold tracking-tight text-slate-950 mt-0.5">
                  {selectedHospital.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {selectedHospital.rating?.toFixed(1)}
                  </span>
                  <span className="text-slate-400">
                    ({formatCompactCount(selectedHospital.reviewCount ?? 0)} reviews)
                  </span>
                  {selectedHospital.open24x7 && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 text-emerald-600">
                        <Clock className="h-3 w-3" />
                        Open 24/7
                      </span>
                    </>
                  )}
                </div>
              </div>
              <button
                onClick={() => setSelectedHospital(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedHospital.description && (
              <p className="text-xs text-slate-500 leading-relaxed">
                {selectedHospital.description}
              </p>
            )}

            {selectedHospital.specialties && selectedHospital.specialties.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedHospital.specialties.map((specialty) => (
                  <span
                    key={specialty}
                    className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-[10px] font-medium text-slate-600"
                  >
                    {specialty}
                  </span>
                ))}
              </div>
            )}

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50/80 border border-black/[0.03] text-center">
              <div>
                <span className="text-[11px] text-slate-400 block">Transit</span>
                <span className="text-xs font-mono font-medium text-slate-900">
                  {selectedHospital.distanceKm} km
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">ICU Beds</span>
                <span className="text-xs font-mono font-medium text-slate-900">
                  {selectedHospital.icuBeds.available}/{selectedHospital.icuBeds.total}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Doctors</span>
                <span className="text-xs font-mono font-medium text-slate-900">
                  {selectedHospital.doctorsAvailable}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Ambulances</span>
                <span className="text-xs font-mono font-medium text-slate-900">
                  {selectedHospital.ambulances?.available ?? (typeof selectedHospital.ambulances === 'number' ? selectedHospital.ambulances : 4)}
                </span>
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="flex items-center gap-2 border-b border-black/[0.04] pb-2">
              <button
                onClick={() => setModalActiveTab('inventory')}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  modalActiveTab === 'inventory'
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Inventory ({selectedHospitalInventory.length})
              </button>
              <button
                onClick={() => setModalActiveTab('allocations')}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  modalActiveTab === 'allocations'
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Recent Allocations ({selectedHospitalAllocations.length})
              </button>
              <button
                onClick={() => setModalActiveTab('specialists')}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  modalActiveTab === 'specialists'
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Specialists ({selectedHospital.doctors?.length ?? 0})
              </button>
            </div>

            {/* Tab Contents */}
            <div className="max-h-72 overflow-y-auto space-y-2">
              {modalActiveTab === 'inventory' ? (
                selectedHospitalInventory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-slate-50/60 border border-black/[0.03] flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-medium text-slate-900">{item.name}</span>
                      <span className="text-slate-400 ml-2">({item.category})</span>
                    </div>
                    <span className="font-mono font-semibold text-slate-800">
                      {item.stock} {item.unit}
                    </span>
                  </div>
                ))
              ) : modalActiveTab === 'allocations' ? (
                selectedHospitalAllocations.map((alloc) => (
                  <div
                    key={alloc.id}
                    className="p-3 rounded-xl bg-slate-50/60 border border-black/[0.03] flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-medium text-slate-900">{alloc.patient}</span>
                      <span className="text-slate-400 ml-2">· {alloc.resource}</span>
                    </div>
                    <span className="text-slate-500 font-mono">{alloc.timestamp}</span>
                  </div>
                ))
              ) : selectedHospital.doctors && selectedHospital.doctors.length > 0 ? (
                selectedHospital.doctors.map((doctor) => (
                  <div
                    key={doctor.id}
                    className="p-3 rounded-xl bg-slate-50/60 border border-black/[0.03] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-7 w-7 rounded-full bg-white border border-black/[0.05] text-slate-500 flex items-center justify-center shrink-0">
                        <Stethoscope className="h-3.5 w-3.5" />
                      </span>
                      <span className="font-medium text-slate-900 truncate">{doctor.name}</span>
                    </div>
                    <span className="text-slate-500 truncate">{doctor.specialty}</span>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-slate-400">
                  No specialists listed for this hospital.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Register & Connect New Hospital Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/35 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#fcf9f5] rounded-3xl max-w-xl w-full border border-stone-900 shadow-editorial-float max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-stone-900/15 pb-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-stone-950">
                  Register &amp; Connect Hospital
                </h2>
                <p className="text-xs text-stone-600 mt-0.5">
                  Add a hospital&apos;s ICU beds, oxygen, ambulances, and blood bank reserves to the live network.
                </p>
              </div>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-900/5 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <HospitalRegistrationForm
              onRegister={async (input: RegisterHospitalInput) => {
                const created = await registerHospital(input);
                setIsRegisterModalOpen(false);
                return created;
              }}
              onCancel={() => setIsRegisterModalOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
