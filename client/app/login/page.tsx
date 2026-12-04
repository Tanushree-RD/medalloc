'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import {
  ACCESS_KEYS,
  PortalAccount,
  ROLE_LABELS,
  UserRole,
  getAccountsForRole,
} from '@/lib/auth';

const ROLE_CARDS: Array<{
  role: UserRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: 'citizen',
    title: 'Citizen',
    description: 'Submit and track your own emergency requests.',
    icon: UserRound,
  },
  {
    role: 'hospital',
    title: 'Hospital Staff',
    description: 'Manage requests, resources, and network inventory.',
    icon: Stethoscope,
  },
];

const MINI_FLOW = [
  { label: 'Submitted', done: true },
  { label: 'Processing', done: true },
  { label: 'Hospital Assigned', done: true, active: true },
  { label: 'Completed', done: false },
];

export default function LoginPage() {
  const { user, isHydrated, login } = useAuth();
  const router = useRouter();

  const [role, setRole] = useState<UserRole>('citizen');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const accounts = getAccountsForRole(role);

  useEffect(() => {
    if (isHydrated && user) {
      router.replace('/app');
    }
  }, [isHydrated, user, router]);

  // Respect the role chosen on the landing page.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const requestedRole = new URLSearchParams(window.location.search).get('role');
    if (requestedRole === 'citizen' || requestedRole === 'hospital') {
      setRole(requestedRole);
    }
  }, []);

  // Pre-fill the first authorized identity whenever the role changes.
  useEffect(() => {
    const firstAccount = getAccountsForRole(role)[0];
    if (firstAccount) {
      setSelectedAccountId(firstAccount.id);
      setEmail(firstAccount.email);
      setPassword(firstAccount.password);
      setError(null);
    }
  }, [role]);

  if (!isHydrated || user) {
    return (
      <div className="min-h-screen bg-[#fafafc] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 rounded-full border-2 border-neutral-900 border-t-transparent animate-spin" />
          <span className="text-xs font-medium text-neutral-400">Restoring session...</span>
        </div>
      </div>
    );
  }

  const handleSelectAccount = (account: PortalAccount) => {
    setSelectedAccountId(account.id);
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const result = login(email, password, role);
    if (!result.success) {
      setError(result.error || 'Unable to sign in with those credentials.');
      setIsSubmitting(false);
      return;
    }

    router.push('/app');
  };

  return (
    <div className="min-h-screen bg-[#fafafc] text-neutral-950 font-sans antialiased selection:bg-neutral-950 selection:text-white">
      <div className="min-h-screen grid lg:grid-cols-[1.02fr_1fr]">
        {/* Brand / context panel */}
        <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-neutral-950 text-white p-12 xl:p-16">
          <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.04] bg-[linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] bg-[size:56px_56px]" />

          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-white text-neutral-950 flex items-center justify-center">
                <span className="text-lg font-semibold tracking-tighter">M</span>
              </div>
              <div>
                <span className="font-semibold text-sm tracking-tight block leading-tight">
                  MedAlloc
                </span>
                <span className="text-[11px] text-neutral-400 block mt-0.5">
                  Emergency Resource Network
                </span>
              </div>
            </Link>
          </div>

          <div className="relative space-y-8 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-[11px] text-neutral-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-breathing-dot" />
              Mangaluru emergency network
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl xl:text-[3.4rem] leading-[1.05] font-semibold tracking-[-0.04em]">
                Every second counts. Allocate with clarity.
              </h1>
              <p className="text-sm xl:text-base text-neutral-400 leading-relaxed">
                A shared, live record between citizens and hospital teams — from the first
                emergency call to the final resource handover.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                  Live request
                </span>
                <span className="text-[10px] font-mono text-neutral-400">REQ-102</span>
              </div>

              <div className="space-y-3">
                {MINI_FLOW.map((step, index) => (
                  <div key={step.label} className="flex items-center gap-3">
                    <div className="relative flex flex-col items-center">
                      <div
                        className={`h-5 w-5 rounded-full flex items-center justify-center border ${
                          step.done
                            ? 'bg-emerald-500 border-emerald-500 text-neutral-950'
                            : 'border-white/20 text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </div>
                      {index < MINI_FLOW.length - 1 && (
                        <div
                          className={`w-px h-5 ${step.done ? 'bg-emerald-500/50' : 'bg-white/10'}`}
                        />
                      )}
                    </div>
                    <span
                      className={`text-xs ${
                        step.active
                          ? 'text-white font-medium'
                          : step.done
                          ? 'text-neutral-300'
                          : 'text-neutral-500'
                      }`}
                    >
                      {step.label}
                    </span>
                    {step.active && (
                      <span className="ml-auto text-[10px] font-medium text-emerald-400">
                        In progress
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
            <div>
              <p className="text-2xl font-semibold tracking-tight">7</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">Hospital hubs</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">24/7</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">Dispatch window</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tracking-tight">4</p>
              <p className="text-[11px] text-neutral-500 mt-0.5">Tracked stages</p>
            </div>
          </div>
        </aside>

        {/* Login form */}
        <main className="flex flex-col min-h-screen">
          <div className="p-6 sm:p-8 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-xs font-medium text-neutral-500 hover:text-neutral-950 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to home
            </Link>

            <div className="lg:hidden flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-neutral-950 text-white flex items-center justify-center text-sm font-semibold">
                M
              </div>
              <span className="text-sm font-semibold tracking-tight">MedAlloc</span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-neutral-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Authorized access
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center px-6 pb-10">
            <div className="w-full max-w-md space-y-7">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-400">
                  <HeartPulse className="h-3.5 w-3.5" />
                  Welcome back
                </div>
                <h1 className="text-3xl sm:text-[2.15rem] font-semibold tracking-[-0.035em] text-neutral-950">
                  Sign in to MedAlloc
                </h1>
                <p className="text-sm text-neutral-500 leading-relaxed">
                  Choose your portal and sign in with an authorized account. Your session is
                  remembered on this browser.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Role cards */}
                <div className="space-y-2.5">
                  <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                    I am signing in as
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {ROLE_CARDS.map((card) => {
                      const Icon = card.icon;
                      const selected = role === card.role;

                      return (
                        <button
                          key={card.role}
                          type="button"
                          onClick={() => setRole(card.role)}
                          aria-pressed={selected}
                          className={`relative text-left rounded-2xl border p-4 transition-all duration-150 cursor-pointer ${
                            selected
                              ? 'border-neutral-950 bg-white shadow-editorial ring-1 ring-neutral-950'
                              : 'border-black/[0.07] bg-white/60 hover:bg-white hover:border-black/[0.12]'
                          }`}
                        >
                          {selected && (
                            <span className="absolute top-3 right-3 h-5 w-5 rounded-full bg-neutral-950 text-white flex items-center justify-center">
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          )}
                          <div
                            className={`h-9 w-9 rounded-xl flex items-center justify-center mb-3 ${
                              selected
                                ? card.role === 'citizen'
                                  ? 'bg-neutral-950 text-white'
                                  : 'bg-emerald-600 text-white'
                                : 'bg-neutral-100 text-neutral-600'
                            }`}
                          >
                            <Icon className="h-4 w-4 stroke-[1.75]" />
                          </div>
                          <span className="text-sm font-semibold text-neutral-950 block">
                            {card.title}
                          </span>
                          <span className="text-[11px] text-neutral-500 leading-snug block mt-1">
                            {card.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Authorized account selector */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                      Authorized accounts
                    </span>
                    <span className="text-[10px] text-neutral-400">
                      {accounts.length} available
                    </span>
                  </div>

                  <div className="space-y-2">
                    {accounts.map((account) => {
                      const selected = selectedAccountId === account.id;

                      return (
                        <button
                          key={account.id}
                          type="button"
                          onClick={() => handleSelectAccount(account)}
                          className={`w-full text-left rounded-xl border px-3.5 py-3 transition-all duration-150 flex items-center gap-3 cursor-pointer ${
                            selected
                              ? 'border-neutral-950 bg-white shadow-editorial-sm'
                              : 'border-black/[0.06] bg-white/60 hover:bg-white hover:border-black/[0.12]'
                          }`}
                        >
                          <div
                            className={`h-9 w-9 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                              selected
                                ? 'bg-neutral-950 text-white'
                                : 'bg-neutral-100 text-neutral-600'
                            }`}
                          >
                            {account.avatarInitials}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-neutral-950 truncate">
                                {account.name}
                              </span>
                              {selected && (
                                <span className="text-[9px] font-medium px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                                  Selected
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                              {account.role === 'hospital'
                                ? account.hospitalName
                                : account.city}
                            </p>
                          </div>
                          {selected ? (
                            <CheckCircle2 className="h-4 w-4 text-neutral-950 shrink-0" />
                          ) : (
                            <span className="h-4 w-4 rounded-full border border-neutral-200 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Credentials */}
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="text-[11px] font-medium text-neutral-600">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
                      <input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          setSelectedAccountId(null);
                        }}
                        autoComplete="email"
                        className="w-full h-11 pl-9 pr-3 rounded-xl bg-white border border-black/[0.08] text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950/10 focus:border-neutral-950 transition"
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="password" className="text-[11px] font-medium text-neutral-600">
                        Password
                      </label>
                      <span className="text-[10px] text-neutral-400">
                        Access key: {ACCESS_KEYS[role]}
                      </span>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          setSelectedAccountId(null);
                        }}
                        autoComplete="current-password"
                        className="w-full h-11 pl-9 pr-10 rounded-xl bg-white border border-black/[0.08] text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950/10 focus:border-neutral-950 transition"
                        placeholder="Enter access key"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((previous) => !previous)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 leading-relaxed">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-12 rounded-full bg-neutral-950 hover:bg-neutral-800 disabled:opacity-60 text-white text-sm font-medium shadow-editorial transition-all active:scale-[0.99] inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in to {ROLE_LABELS[role]}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="flex items-start gap-2.5 rounded-xl bg-neutral-100/70 border border-black/[0.04] p-3.5">
                <MapPin className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-neutral-500 leading-relaxed">
                  Access is limited to authorized citizen and hospital accounts. Session data
                  stays on this browser and is never sent to a third party.
                </p>
              </div>

              <p className="text-center text-[11px] text-neutral-400">
                <Clock className="h-3 w-3 inline-block mr-1 -mt-0.5" />
                Session persists across refreshes until you sign out.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
