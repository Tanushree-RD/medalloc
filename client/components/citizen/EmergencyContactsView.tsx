'use client';

import React from 'react';
import {
  Building2,
  Flame,
  HeartPulse,
  MapPin,
  Phone,
  Shield,
  Siren,
  Users,
} from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';

const HELPLINES = [
  {
    number: '108',
    title: 'Ambulance',
    description: 'Free emergency ambulance dispatch across Mangaluru and Dakshina Kannada.',
    icon: Siren,
    cardClass: 'bg-neutral-950 text-white',
    iconClass: 'bg-white/10 text-rose-300 border-white/10',
    numberClass: 'text-white',
    descriptionClass: 'text-neutral-400',
    buttonClass: 'bg-white text-neutral-950 hover:bg-neutral-100',
  },
  {
    number: '112',
    title: 'National Emergency',
    description: 'Single emergency response number for police, fire, and medical help.',
    icon: Shield,
    cardClass: 'bg-white',
    iconClass: 'bg-rose-50 text-rose-600 border-rose-100',
    numberClass: 'text-neutral-950',
    descriptionClass: 'text-neutral-500',
    buttonClass: 'bg-rose-600 text-white hover:bg-rose-700',
  },
  {
    number: '104',
    title: 'Health Helpline',
    description: 'Medical guidance, hospital information, and health scheme support.',
    icon: HeartPulse,
    cardClass: 'bg-white',
    iconClass: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    numberClass: 'text-neutral-950',
    descriptionClass: 'text-neutral-500',
    buttonClass: 'bg-emerald-600 text-white hover:bg-emerald-700',
  },
  {
    number: '100',
    title: 'Police',
    description: 'Immediate police assistance and law enforcement response.',
    icon: Shield,
    cardClass: 'bg-white',
    iconClass: 'bg-blue-50 text-blue-600 border-blue-100',
    numberClass: 'text-neutral-950',
    descriptionClass: 'text-neutral-500',
    buttonClass: 'bg-blue-600 text-white hover:bg-blue-700',
  },
  {
    number: '101',
    title: 'Fire & Rescue',
    description: 'Fire brigade, rescue, and hazardous incident response.',
    icon: Flame,
    cardClass: 'bg-white',
    iconClass: 'bg-amber-50 text-amber-600 border-amber-100',
    numberClass: 'text-neutral-950',
    descriptionClass: 'text-neutral-500',
    buttonClass: 'bg-amber-600 text-white hover:bg-amber-700',
  },
  {
    number: '1091',
    title: 'Women Helpline',
    description: '24/7 support for women in distress or unsafe situations.',
    icon: Users,
    cardClass: 'bg-white',
    iconClass: 'bg-purple-50 text-purple-600 border-purple-100',
    numberClass: 'text-neutral-950',
    descriptionClass: 'text-neutral-500',
    buttonClass: 'bg-purple-600 text-white hover:bg-purple-700',
  },
];

export function EmergencyContactsView() {
  const { hospitals } = useMedAlloc();

  return (
    <div className="space-y-8 pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950">
          Emergency Contacts
        </h1>
        <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-1 max-w-2xl leading-relaxed">
          Save these numbers before you need them. In a life-threatening emergency, call 108 and
          seek the nearest emergency department immediately.
        </p>
      </div>

      <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {HELPLINES.map((helpline) => {
          const Icon = helpline.icon;
          return (
            <div
              key={helpline.number}
              className={`rounded-3xl border p-5 sm:p-6 space-y-4 shadow-editorial ${
                helpline.cardClass === 'bg-white'
                  ? 'bg-white border-black/[0.05]'
                  : helpline.cardClass + ' border-white/10'
              }`}
            >
              <div className="flex items-start justify-between">
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center ${helpline.iconClass}`}
                >
                  <Icon className="h-4 w-4 stroke-[1.75]" />
                </div>
                <span
                  className={`text-2xl sm:text-3xl font-semibold tracking-[-0.03em] ${helpline.numberClass}`}
                >
                  {helpline.number}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className={`text-sm font-semibold tracking-tight ${helpline.numberClass}`}>
                  {helpline.title}
                </h2>
                <p className={`text-[11px] leading-relaxed ${helpline.descriptionClass}`}>
                  {helpline.description}
                </p>
              </div>

              <a
                href={`tel:${helpline.number}`}
                className={`inline-flex items-center justify-center gap-1.5 h-9 w-full rounded-full text-xs font-medium transition ${helpline.buttonClass}`}
              >
                <Phone className="h-3.5 w-3.5" />
                Call {helpline.number}
              </a>
            </div>
          );
        })}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-neutral-950">
            Hospital emergency desks
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Direct lines for the regional facilities in this network
          </p>
        </div>

        <div className="rounded-3xl bg-white border border-black/[0.05] shadow-editorial overflow-hidden divide-y divide-black/[0.04]">
          {hospitals.map((hospital) => (
            <div
              key={hospital.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-neutral-50/60 transition"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="h-9 w-9 rounded-full bg-neutral-100 text-neutral-600 flex items-center justify-center shrink-0">
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-neutral-900 truncate">
                    {hospital.name}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {hospital.location}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="text-[10px] text-neutral-400 hidden md:inline">
                  {hospital.contact}
                </span>
                <a
                  href="tel:108"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-neutral-950 text-white text-[10px] font-medium hover:bg-neutral-800 transition"
                >
                  <Phone className="h-3 w-3" />
                  Call
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4 flex items-start gap-3">
        <Siren className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
        <p className="text-[11px] text-rose-800 leading-relaxed">
          If someone is unconscious, bleeding heavily, or struggling to breathe, call 108
          immediately. Do not wait for an online request to be processed.
        </p>
      </div>
    </div>
  );
}
