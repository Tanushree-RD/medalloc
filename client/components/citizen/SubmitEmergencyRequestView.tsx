'use client';

import React, { useEffect, useState } from 'react';
import {
  Ambulance,
  BedDouble,
  CheckCircle2,
  Droplet,
  HeartPulse,
  Info,
  Minus,
  Pill,
  Plus,
  Send,
  ShieldCheck,
  Siren,
  Wind,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AppPage, useMedAlloc } from '@/context/MedAllocContext';
import { EmergencyRequest, PriorityLevel } from '@/lib/types';
import { STATUS_LABELS, getPriorityBadgeClass, getStatusBadgeClass } from '@/lib/status';

interface SubmitEmergencyRequestViewProps {
  onNavigate: (page: AppPage) => void;
}

type ResourceType =
  | 'Blood Products'
  | 'ICU Bed'
  | 'Ventilator'
  | 'Pharmaceuticals'
  | 'Medical Oxygen'
  | 'Ambulance';

const RESOURCE_OPTIONS: Array<{
  value: ResourceType;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: 'Blood Products', label: 'Blood', hint: 'Any blood group', icon: Droplet },
  { value: 'ICU Bed', label: 'ICU Bed', hint: 'Critical care bed', icon: BedDouble },
  { value: 'Ventilator', label: 'Ventilator', hint: 'Mechanical support', icon: Wind },
  { value: 'Pharmaceuticals', label: 'Medicine', hint: 'Emergency drugs', icon: Pill },
  { value: 'Medical Oxygen', label: 'Oxygen', hint: '50L cylinders', icon: HeartPulse },
  { value: 'Ambulance', label: 'Ambulance', hint: 'ALS rapid response', icon: Ambulance },
];

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const PRIORITIES: PriorityLevel[] = ['Critical', 'High', 'Medium', 'Low'];

const PRIORITY_HINTS: Record<PriorityLevel, string> = {
  Critical: 'Life-threatening, immediate',
  High: 'Urgent, within the hour',
  Medium: 'Needs attention today',
  Low: 'Routine / follow-up',
};

export function SubmitEmergencyRequestView({ onNavigate }: SubmitEmergencyRequestViewProps) {
  const { user } = useAuth();
  const { hospitals, submitCitizenRequest } = useMedAlloc();

  const [patientName, setPatientName] = useState(user?.name || '');
  const [patientAge, setPatientAge] = useState(42);
  const [patientGender, setPatientGender] = useState<'M' | 'F' | 'Other'>('M');
  const [patientLocation, setPatientLocation] = useState(user?.city || '');
  const [originHospital, setOriginHospital] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType>('Blood Products');
  const [bloodGroup, setBloodGroup] = useState(user?.bloodGroup || 'A+');
  const [bloodComponent, setBloodComponent] = useState<string>('Whole Blood');
  const [medicineName, setMedicineName] = useState('Paracetamol (500mg IV)');
  const [quantity, setQuantity] = useState(2);
  const [priority, setPriority] = useState<PriorityLevel>('Critical');
  const [emergencyNotes, setEmergencyNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<EmergencyRequest | null>(null);

  useEffect(() => {
    if (!originHospital && hospitals.length > 0) {
      setOriginHospital(hospitals[0].name);
    }
  }, [hospitals, originHospital]);

  const resetForm = () => {
    setPatientName(user?.name || '');
    setPatientAge(42);
    setPatientGender('M');
    setPatientLocation(user?.city || '');
    setOriginHospital(hospitals[0]?.name || '');
    setResourceType('Blood Products');
    setBloodGroup(user?.bloodGroup || 'A+');
    setMedicineName('Paracetamol (500mg IV)');
    setQuantity(2);
    setPriority('Critical');
    setEmergencyNotes('');
    setFormError(null);
    setSubmittedRequest(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!patientName.trim()) {
      setFormError('Enter the patient name or a triage identifier.');
      return;
    }
    if (!patientLocation.trim()) {
      setFormError('Enter the patient location so the nearest hospital can be matched.');
      return;
    }
    if (!originHospital) {
      setFormError('Select the facility closest to the patient.');
      return;
    }
    if (quantity < 1) {
      setFormError('Request at least one unit, bed, or resource.');
      return;
    }

    try {
      const request = submitCitizenRequest({
        patientName: patientName.trim(),
        patientAge,
        patientGender,
        patientLocation: patientLocation.trim(),
        originHospital,
        resourceType,
        bloodGroup: resourceType === 'Blood Products' ? bloodGroup : undefined,
        bloodComponent: resourceType === 'Blood Products' ? bloodComponent : undefined,
        medicineName: resourceType === 'Pharmaceuticals' ? medicineName : undefined,
        quantity,
        priority,
        emergencyNotes:
          emergencyNotes.trim() ||
          `${priority} priority request for ${resourceType} submitted through the citizen portal.`,
      });

      setSubmittedRequest(request);
      setFormError(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setFormError('The request could not be submitted. Please try again.');
    }
  };

  if (submittedRequest) {
    return (
      <div className="space-y-8 pb-16 max-w-3xl">
        <div className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial p-8 sm:p-10 text-center space-y-6">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              Request received
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
              Your emergency request is in the queue.
            </h1>
            <p className="text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
              Hospital staff can now review <span className="font-medium text-slate-800">{submittedRequest.id}</span>.
              Keep this page open or return to tracking at any time.
            </p>
          </div>

          <div className="mx-auto max-w-md rounded-2xl border border-black/[0.05] bg-slate-50/70 p-4 text-left space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Request ID</span>
              <span className="text-xs font-mono font-medium text-slate-900">
                {submittedRequest.id}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Resource</span>
              <span className="text-xs font-medium text-slate-900 text-right">
                {submittedRequest.resource}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Patient</span>
              <span className="text-xs font-medium text-slate-900">
                {submittedRequest.patientName}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Status</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-medium ${getStatusBadgeClass(
                  submittedRequest.status
                )}`}
              >
                {STATUS_LABELS[submittedRequest.status]}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Priority</span>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-medium ${getPriorityBadgeClass(
                  submittedRequest.priority
                )}`}
              >
                {submittedRequest.priority}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => onNavigate('Track Request Status')}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-sm font-medium transition"
            >
              Track this request
              <Send className="h-4 w-4" />
            </button>
            <button
              onClick={resetForm}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-white hover:bg-slate-50 text-slate-900 border border-black/[0.08] text-sm font-medium transition"
            >
              Submit another request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Submit Emergency Request
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Provide clear details so hospital staff can match the right resource quickly.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] text-[11px] text-slate-500 shadow-editorial-sm self-start sm:self-auto">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          Visible only to you and hospital staff
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-6 lg:gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial overflow-hidden"
        >
          {/* Patient details */}
          <section className="p-6 sm:p-7 space-y-5 border-b border-black/[0.04]">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-slate-950 text-white text-[10px] font-semibold flex items-center justify-center">
                1
              </span>
              <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                Patient details
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="patientName" className="text-[11px] font-medium text-slate-600">
                  Patient name
                </label>
                <input
                  id="patientName"
                  type="text"
                  value={patientName}
                  onChange={(event) => setPatientName(event.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-black/[0.08] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-950/10 focus:border-slate-950 transition"
                  placeholder="Full name or triage identifier"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="patientAge" className="text-[11px] font-medium text-slate-600">
                  Age
                </label>
                <input
                  id="patientAge"
                  type="number"
                  min={0}
                  max={120}
                  value={patientAge}
                  onChange={(event) => setPatientAge(Number(event.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-black/[0.08] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-950/10 focus:border-slate-950 transition"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-slate-600">Gender</span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-black/[0.03]">
                  {(['M', 'F', 'Other'] as const).map((gender) => (
                    <button
                      key={gender}
                      type="button"
                      onClick={() => setPatientGender(gender)}
                      className={`h-8 rounded-lg text-xs font-medium transition ${
                        patientGender === gender
                          ? 'bg-white text-slate-950 shadow-editorial-sm'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {gender === 'M' ? 'Male' : gender === 'F' ? 'Female' : 'Other'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Location */}
          <section className="p-6 sm:p-7 space-y-5 border-b border-black/[0.04]">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-slate-950 text-white text-[10px] font-semibold flex items-center justify-center">
                2
              </span>
              <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                Location & receiving facility
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="patientLocation" className="text-[11px] font-medium text-slate-600">
                  Patient location
                </label>
                <input
                  id="patientLocation"
                  type="text"
                  value={patientLocation}
                  onChange={(event) => setPatientLocation(event.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-black/[0.08] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-950/10 focus:border-slate-950 transition"
                  placeholder="Area, city, or landmark"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="originHospital" className="text-[11px] font-medium text-slate-600">
                  Closest facility
                </label>
                <select
                  id="originHospital"
                  value={originHospital}
                  onChange={(event) => setOriginHospital(event.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-black/[0.08] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-950/10 focus:border-slate-950 transition"
                >
                  {hospitals.map((hospital) => (
                    <option key={hospital.id} value={hospital.name}>
                      {hospital.shortName || hospital.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Resource */}
          <section className="p-6 sm:p-7 space-y-5 border-b border-black/[0.04]">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-slate-950 text-white text-[10px] font-semibold flex items-center justify-center">
                3
              </span>
              <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                Resource needed
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {RESOURCE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = resourceType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setResourceType(option.value)}
                    className={`text-left rounded-xl border p-3.5 transition-all ${
                      selected
                        ? 'bg-slate-950 border-slate-950 text-white shadow-editorial'
                        : 'bg-white border-black/[0.07] text-slate-900 hover:border-black/[0.15]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 mb-2 ${
                        selected ? 'text-white' : 'text-slate-500'
                      }`}
                    />
                    <span className="text-xs font-semibold block">{option.label}</span>
                    <span
                      className={`text-[10px] block mt-0.5 ${
                        selected ? 'text-slate-400' : 'text-slate-400'
                      }`}
                    >
                      {option.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            {resourceType === 'Blood Products' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <span className="text-[11px] font-medium text-slate-600">Blood group</span>
                  <div className="flex flex-wrap gap-1.5">
                    {BLOOD_GROUPS.map((group) => (
                      <button
                        key={group}
                        type="button"
                        onClick={() => setBloodGroup(group)}
                        className={`h-8 px-3 rounded-full text-xs font-medium border transition ${
                          bloodGroup === group
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-white text-slate-600 border-black/[0.08] hover:border-black/[0.18]'
                        }`}
                      >
                        {group}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-medium text-slate-600">Blood component</span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Whole Blood', 'Packed RBC', 'Platelets', 'Plasma'].map((comp) => (
                      <button
                        key={comp}
                        type="button"
                        onClick={() => setBloodComponent(comp)}
                        className={`h-7 px-3 rounded-lg text-[11px] font-medium border transition ${
                          bloodComponent === comp
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-white text-slate-600 border-black/[0.08] hover:border-black/[0.18]'
                        }`}
                      >
                        {comp}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {resourceType === 'Pharmaceuticals' && (
              <div className="space-y-1.5">
                <label htmlFor="medicineName" className="text-[11px] font-medium text-slate-600">
                  Medicine name
                </label>
                <input
                  id="medicineName"
                  type="text"
                  value={medicineName}
                  onChange={(event) => setMedicineName(event.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-black/[0.08] text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-950/10 focus:border-slate-950 transition"
                  placeholder="e.g. Paracetamol (500mg IV)"
                />
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-black/[0.04] px-4 py-3">
              <div>
                <p className="text-xs font-medium text-slate-900">Quantity required</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {resourceType === 'ICU Bed'
                    ? 'Number of beds'
                    : resourceType === 'Blood Products'
                    ? 'Units of blood'
                    : resourceType === 'Medical Oxygen'
                    ? '50L cylinders'
                    : 'Units requested'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  className="h-8 w-8 rounded-lg bg-white border border-black/[0.08] text-slate-600 hover:text-slate-950 flex items-center justify-center transition"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-semibold text-slate-950">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((value) => Math.min(20, value + 1))}
                  className="h-8 w-8 rounded-lg bg-white border border-black/[0.08] text-slate-600 hover:text-slate-950 flex items-center justify-center transition"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* Priority */}
          <section className="p-6 sm:p-7 space-y-5">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-slate-950 text-white text-[10px] font-semibold flex items-center justify-center">
                4
              </span>
              <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                Priority & notes
              </h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRIORITIES.map((level) => {
                const selected = priority === level;
                const dotClass =
                  level === 'Critical'
                    ? 'bg-rose-500'
                    : level === 'High'
                    ? 'bg-amber-500'
                    : level === 'Medium'
                    ? 'bg-blue-500'
                    : 'bg-slate-400';

                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    className={`text-left rounded-xl border p-3 transition-all ${
                      selected
                        ? 'border-slate-950 bg-white shadow-editorial-sm ring-1 ring-slate-950'
                        : 'border-black/[0.07] bg-white hover:border-black/[0.15]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                      <span className="text-xs font-semibold text-slate-900">{level}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-1 leading-snug">
                      {PRIORITY_HINTS[level]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="emergencyNotes" className="text-[11px] font-medium text-slate-600">
                Emergency notes <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <textarea
                id="emergencyNotes"
                rows={3}
                value={emergencyNotes}
                onChange={(event) => setEmergencyNotes(event.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-black/[0.08] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-950/10 focus:border-slate-950 transition resize-none"
                placeholder="Describe the emergency, symptoms, or any clinical context that may help the hospital team."
              />
            </div>

            {formError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {formError}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm shadow-emerald-600/20 transition-all active:scale-[0.99] inline-flex items-center justify-center gap-2"
            >
              <Send className="h-4 w-4" />
              Submit to hospital queue
            </button>

            <p className="text-center text-[10px] text-slate-400 leading-relaxed">
              Shared with the hospital team on duty. For immediate danger, call 108.
            </p>
          </section>
        </form>

        {/* Side guidance */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white border border-black/[0.05] shadow-editorial p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-slate-400" />
              <h3 className="text-sm font-semibold tracking-tight text-slate-950">
                What happens next
              </h3>
            </div>

            <div className="space-y-4">
              {[
                {
                  title: 'Submitted',
                  description: 'Your request enters the hospital queue immediately.',
                },
                {
                  title: 'Processing',
                  description: 'Hospital staff review availability and patient priority.',
                },
                {
                  title: 'Hospital Assigned',
                  description: 'The closest facility with stock is reserved for you.',
                },
                {
                  title: 'Completed',
                  description: 'Resources are handed over and the request is closed.',
                },
              ].map((step, index) => (
                <div key={step.title} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="h-5 w-5 rounded-full bg-slate-100 text-slate-600 text-[9px] font-semibold flex items-center justify-center">
                      {index + 1}
                    </div>
                    {index < 3 && <div className="w-px flex-1 bg-slate-200 mt-1" />}
                  </div>
                  <div className="pb-1">
                    <p className="text-xs font-medium text-slate-900">{step.title}</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed mt-0.5">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-950 text-white p-5 space-y-3">
            <div className="h-9 w-9 rounded-xl bg-white/10 border border-white/10 text-rose-300 flex items-center justify-center">
              <Siren className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-tight">Life-threatening emergency?</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed mt-1">
                Call 108 now. Submit this request in parallel so the hospital network can prepare.
              </p>
            </div>
            <a
              href="tel:108"
              className="inline-flex items-center justify-center gap-1.5 h-9 w-full rounded-full bg-white text-slate-950 text-xs font-medium hover:bg-slate-100 transition"
            >
              Call 108 ambulance
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
