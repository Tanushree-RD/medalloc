'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowRight,
  Building2,
  MapPin,
  Phone,
  Sparkles,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { LiveResourceSearch } from '@/components/landing/LiveResourceSearch';

export default function LandingPage() {
  const { user, isHydrated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isHydrated && user) {
      router.replace('/app');
    }
  }, [isHydrated, user, router]);

  if (!isHydrated || user) {
    return (
      <div className="min-h-screen ppt-mesh flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 rounded-full border-2 border-stone-900 border-t-transparent animate-spin" />
          <span className="text-xs font-medium text-stone-600">Preparing MedAlloc...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen ppt-mesh text-stone-900 font-sans antialiased flex flex-col">
      {/* Minimal Header */}
      <header className="sticky top-0 z-40 border-b border-stone-900/15 bg-[#f7f2ec]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <Image
              src="/medalloc-logo.png"
              alt="MedAlloc logo"
              width={40}
              height={36}
              className="h-9 w-auto rounded-xl bg-white p-1 border border-stone-900/20 shadow-xs object-contain"
            />
            <div>
              <span className="font-serif font-semibold text-base tracking-tight text-stone-950 block leading-tight">
                MedAlloc
              </span>
              <span className="text-[10px] uppercase tracking-[0.14em] text-stone-500 block">
                Mangaluru Network
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login?role=hospital&mode=register"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-stone-900/30 bg-[#fcf9f5]/85 text-xs font-medium text-stone-800 hover:bg-white transition"
            >
              <Building2 className="h-3.5 w-3.5" />
              Register Hospital
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 h-9 px-5 rounded-full bg-stone-900 hover:bg-stone-800 text-[#fcf9f5] text-xs font-semibold border border-stone-900 transition"
            >
              Sign in
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Clean Hero + 2 Portals */}
        <section className="max-w-6xl mx-auto px-6 pt-12 sm:pt-16 pb-12 space-y-10">
          <div className="max-w-2xl space-y-5">
            <div className="relative inline-flex items-center px-7 py-2.5 rounded-full border border-stone-900/80 bg-[#fcf9f5]/60">
              <span className="font-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-stone-950">
                MedAlloc
              </span>
              <Sparkles className="h-4 w-4 text-stone-900 absolute -top-2 right-5 bg-[#f5efe9] rounded-full p-0.5" />
            </div>

            <h1 className="text-3xl sm:text-5xl leading-[1.1] font-serif font-medium tracking-[-0.025em] text-stone-950">
              Right resource, right patient, right time.
            </h1>

            <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
              Live emergency coordination for blood units, ICU beds, and critical medicines across connected Mangaluru hospitals.
            </p>
          </div>

          {/* 2 Portal Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            <button
              type="button"
              onClick={() => router.push('/login?role=citizen')}
              className="group text-left rounded-3xl bg-[#fcf9f5]/85 backdrop-blur-md border border-stone-900/75 shadow-editorial hover:shadow-editorial-hover hover:-translate-y-0.5 transition-all duration-200 p-7 flex flex-col justify-between cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3.5 py-1 rounded-full bg-[#b7cbe3] border border-stone-900/75 text-xs font-semibold text-stone-950">
                    Citizen / Patient
                  </span>
                  <UserRound className="h-5 w-5 text-stone-800" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-serif text-2xl font-medium text-stone-950">
                    Request Emergency Help
                  </h2>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Submit a blood, ICU bed, or medicine request and immediately see which hospital was assigned with map directions.
                  </p>
                </div>
              </div>
              <div className="pt-5 flex items-center justify-between border-t border-stone-900/15 mt-6">
                <span className="text-sm font-semibold text-stone-950">Continue as Citizen</span>
                <span className="h-9 w-9 rounded-full bg-stone-900 text-[#fcf9f5] flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </button>

            <div className="rounded-3xl bg-[#fcf9f5]/85 backdrop-blur-md border border-stone-900/75 shadow-editorial hover:shadow-editorial-hover transition-all duration-200 p-7 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-3.5 py-1 rounded-full bg-[#edb9c4] border border-stone-900/75 text-xs font-semibold text-stone-950">
                    Hospital Staff / Admin
                  </span>
                  <Stethoscope className="h-5 w-5 text-stone-800" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-serif text-2xl font-medium text-stone-950">
                    Connect &amp; Manage Hospital
                  </h2>
                  <p className="text-sm text-stone-600 leading-relaxed">
                    Register your hospital with beds and blood bank stock, fulfill emergency requests, or request supplies from partner hospitals.
                  </p>
                </div>
              </div>
              <div className="pt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-900/15 mt-6">
                <button
                  type="button"
                  onClick={() => router.push('/login?role=hospital')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-stone-950 hover:underline cursor-pointer"
                >
                  <span>Hospital Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/login?role=hospital&mode=register')}
                  className="px-4 py-2 rounded-full bg-stone-900 hover:bg-stone-800 text-[#fcf9f5] text-xs font-semibold transition cursor-pointer"
                >
                  Register Hospital
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Live Availability Check */}
        <LiveResourceSearch />
      </main>

      <footer className="border-t border-stone-900/20 bg-[#fcf9f5]/70">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-600">
          <div className="flex items-center gap-2.5">
            <Image
              src="/medalloc-logo.png"
              alt="MedAlloc logo"
              width={28}
              height={24}
              className="h-6 w-auto rounded-md bg-white p-0.5 border border-stone-900/20 object-contain"
            />
            <span>MedAlloc · Emergency Resource Coordination</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              Mangaluru, Karnataka
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" />
              108 Emergency
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
