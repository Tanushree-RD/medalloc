'use client';

import React, { useState } from 'react';
import { Building2, CheckCircle2, Droplet, BedDouble, MapPin } from 'lucide-react';
import { Hospital, RegisterHospitalInput } from '@/lib/types';

const AREA_PRESETS: Array<{ label: string; lat: number; lon: number }> = [
  { label: 'Kadri, Mangaluru', lat: 12.8886, lon: 74.8559 },
  { label: 'Bejai, Mangaluru', lat: 12.8861, lon: 74.8427 },
  { label: 'Surathkal, Mangaluru', lat: 13.0098, lon: 74.7942 },
  { label: 'Kavoor, Mangaluru', lat: 12.9276, lon: 74.8511 },
  { label: 'Pumpwell, Mangaluru', lat: 12.8676, lon: 74.8663 },
  { label: 'Hampankatta, Mangaluru', lat: 12.8729, lon: 74.8492 },
  { label: 'Kankanady, Mangaluru', lat: 12.8665, lon: 74.8551 },
  { label: 'Deralakatte, Mangaluru', lat: 12.808, lon: 74.886 },
];

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

interface HospitalRegistrationFormProps {
  includeStaffAccount?: boolean;
  onRegister: (
    input: RegisterHospitalInput,
    staffMeta?: { staffName: string; staffEmail: string }
  ) => Promise<Hospital>;
  onCancel?: () => void;
  submitLabel?: string;
}

export function HospitalRegistrationForm({
  includeStaffAccount = false,
  onRegister,
  onCancel,
  submitLabel = 'Register & Connect Hospital',
}: HospitalRegistrationFormProps) {
  const [name, setName] = useState('');
  const [areaIdx, setAreaIdx] = useState(0);
  const [customLocation, setCustomLocation] = useState('');
  const [contact, setContact] = useState('+91 824 240 1080');
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');

  const [icuTotal, setIcuTotal] = useState(30);
  const [icuAvailable, setIcuAvailable] = useState(10);
  const [oxygenCylinders, setOxygenCylinders] = useState(40);
  const [ambulancesAvailable, setAmbulancesAvailable] = useState(4);

  const [bloodStock, setBloodStock] = useState<Record<string, number>>({
    'O+': 15,
    'O-': 6,
    'A+': 12,
    'A-': 4,
    'B+': 12,
    'B-': 4,
    'AB+': 6,
    'AB-': 2,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your hospital name.');
      return;
    }
    if (includeStaffAccount && !staffName.trim()) {
      setError('Please enter the staff / admin contact name.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const preset = AREA_PRESETS[areaIdx] || AREA_PRESETS[0];
      const locationText = customLocation.trim() || preset.label;

      await onRegister(
        {
          name: name.trim(),
          location: locationText,
          latitude: preset.lat,
          longitude: preset.lon,
          contact: contact.trim() || '108',
          icuTotal: Math.max(1, icuTotal),
          icuAvailable: Math.max(0, Math.min(icuTotal, icuAvailable)),
          bloodAvailability: bloodStock,
          oxygenCylinders: Math.max(0, oxygenCylinders),
          ambulancesTotal: Math.max(ambulancesAvailable, 4),
          ambulancesAvailable: Math.max(0, ambulancesAvailable),
        },
        includeStaffAccount
          ? {
              staffName: staffName.trim(),
              staffEmail:
                staffEmail.trim() ||
                `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')}@medalloc.health`,
            }
          : undefined
      );
    } catch {
      setError('Could not register hospital. Please check the form and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Hospital Details */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
          <Building2 className="h-3.5 w-3.5" />
          <span>Hospital Details</span>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-stone-600">Hospital Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. City Care Hospital"
            className="w-full h-10 px-3 rounded-xl bg-white border border-stone-900/15 text-xs text-stone-900 focus:outline-none focus:border-stone-900"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-stone-600 flex items-center gap-1">
              <MapPin className="h-3 w-3" /> Area in Mangaluru
            </label>
            <select
              value={areaIdx}
              onChange={(e) => setAreaIdx(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl bg-white border border-stone-900/15 text-xs text-stone-900 focus:outline-none focus:border-stone-900"
            >
              {AREA_PRESETS.map((area, idx) => (
                <option key={area.label} value={idx}>
                  {area.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-stone-600">Emergency Desk Phone</label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="+91 824 ..."
              className="w-full h-10 px-3 rounded-xl bg-white border border-stone-900/15 text-xs text-stone-900 focus:outline-none focus:border-stone-900"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-stone-600">
            Address / Landmark (optional)
          </label>
          <input
            type="text"
            value={customLocation}
            onChange={(e) => setCustomLocation(e.target.value)}
            placeholder="Leave empty to use selected area"
            className="w-full h-10 px-3 rounded-xl bg-white border border-stone-900/15 text-xs text-stone-900 focus:outline-none focus:border-stone-900"
          />
        </div>

        {includeStaffAccount && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-stone-600">Staff / Admin Name</label>
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="e.g. Dr. Meera Pai"
                className="w-full h-10 px-3 rounded-xl bg-white border border-stone-900/15 text-xs text-stone-900 focus:outline-none focus:border-stone-900"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-stone-600">Official Email</label>
              <input
                type="email"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="desk@hospital.org"
                className="w-full h-10 px-3 rounded-xl bg-white border border-stone-900/15 text-xs text-stone-900 focus:outline-none focus:border-stone-900"
              />
            </div>
          </div>
        )}
      </div>

      {/* ICU, Oxygen & Ambulances */}
      <div className="space-y-3 pt-2 border-t border-stone-900/10">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
          <BedDouble className="h-3.5 w-3.5" />
          <span>Beds, Oxygen &amp; Ambulances</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-stone-600">Total ICU</label>
            <input
              type="number"
              min={1}
              value={icuTotal}
              onChange={(e) => setIcuTotal(Number(e.target.value))}
              className="w-full h-9 px-2.5 rounded-lg bg-white border border-stone-900/15 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-stone-600">Available ICU</label>
            <input
              type="number"
              min={0}
              max={icuTotal}
              value={icuAvailable}
              onChange={(e) => setIcuAvailable(Number(e.target.value))}
              className="w-full h-9 px-2.5 rounded-lg bg-white border border-stone-900/15 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-stone-600">Oxygen (50L)</label>
            <input
              type="number"
              min={0}
              value={oxygenCylinders}
              onChange={(e) => setOxygenCylinders(Number(e.target.value))}
              className="w-full h-9 px-2.5 rounded-lg bg-white border border-stone-900/15 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-stone-600">Ambulances</label>
            <input
              type="number"
              min={0}
              value={ambulancesAvailable}
              onChange={(e) => setAmbulancesAvailable(Number(e.target.value))}
              className="w-full h-9 px-2.5 rounded-lg bg-white border border-stone-900/15 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Blood Bank Stock */}
      <div className="space-y-3 pt-2 border-t border-stone-900/10">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
          <Droplet className="h-3.5 w-3.5 text-rose-600" />
          <span>Blood Bank Units Available</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {BLOOD_GROUPS.map((grp) => (
            <div key={grp} className="space-y-1">
              <label className="text-[10px] font-semibold text-stone-700">{grp}</label>
              <input
                type="number"
                min={0}
                value={bloodStock[grp] ?? 0}
                onChange={(e) =>
                  setBloodStock((prev) => ({
                    ...prev,
                    [grp]: Math.max(0, Number(e.target.value)),
                  }))
                }
                className="w-full h-8 px-2 rounded-lg bg-white border border-stone-900/15 text-xs font-mono"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-10 px-4 rounded-full border border-stone-900/20 text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="h-10 px-5 rounded-full bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-[#fcf9f5] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{submitting ? 'Connecting...' : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
