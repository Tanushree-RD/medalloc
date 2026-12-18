'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BedDouble,
  Building2,
  CheckCircle2,
  Clock,
  Droplet,
  Package,
  PieChart as PieIcon,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';
import { getForecast } from '@/lib/api';
import { ForecastResponseData } from '@/lib/types';

const STATUS_COLORS: Record<string, string> = {
  Submitted: '#a3a3a3',
  Processing: '#f59e0b',
  'Hospital Assigned': '#3b82f6',
  Completed: '#10b981',
  Cancelled: '#f43f5e',
};

const RESOURCE_COLORS = ['#171717', '#10b981', '#3b82f6', '#f59e0b', '#a3a3a3', '#f43f5e'];

export function HospitalAnalyticsView({
  initialFocusForecast = false,
}: {
  initialFocusForecast?: boolean;
}) {
  const { requests, hospitals, inventory, allocationHistory, lowStockAlerts, backendConnected } =
    useMedAlloc();
  const [forecast, setForecast] = useState<ForecastResponseData | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);

  const loadForecast = async (refresh = false) => {
    setForecastLoading(true);
    try {
      if (backendConnected) {
        const res = await getForecast(refresh);
        setForecast(res.data);
      } else {
        // Local burn-rate fallback
        const sortedRisks = [...inventory]
          .map((item) => {
            const dailyBurn = item.category === 'Blood' ? 4 : item.category === 'ICU Beds' ? 2 : 18;
            const hoursToThreshold = Math.max(4, Math.round((item.stock / dailyBurn) * 24));
            return {
              id: item.id,
              hospitalId: item.hospitalId,
              hospitalName: item.hospitalName,
              category: item.category,
              resourceName: item.name,
              currentStock: item.stock,
              minThreshold: item.minThreshold,
              unit: item.unit,
              projectedDailyBurn: dailyBurn,
              hoursToThreshold,
              daysRemaining: Math.round((hoursToThreshold / 24) * 10) / 10,
              riskLevel: (item.stock <= Math.floor(item.minThreshold / 2)
                ? 'Critical'
                : item.stock <= item.minThreshold
                ? 'Elevated'
                : 'Stable') as 'Critical' | 'Elevated' | 'Stable',
            };
          })
          .sort((a, b) => a.hoursToThreshold - b.hoursToThreshold)
          .slice(0, 6);

        const totalBlood = hospitals.reduce(
          (sum, h) => sum + Object.values(h.bloodAvailability || {}).reduce((a, b) => a + b, 0),
          0
        );
        const totalIcu = hospitals.reduce((sum, h) => sum + h.icuBeds.available, 0);

        setForecast({
          provider: 'Local Burn-Rate Forecaster',
          groqConfigured: false,
          executiveSummary: `${sortedRisks.filter((r) => r.riskLevel !== 'Stable').length} lines face elevated stockout risk over the next 72 hours.`,
          recommendations: [
            'Prioritize O- and A+ replenishment at Unity Hospital and Father Muller Hospital.',
            'Route non-critical ICU admissions away from facilities with < 7 beds available.',
            'Connect Express backend with GROQ_API_KEY for live LLM supply-chain forecasting.',
          ],
          atRiskItems: sortedRisks,
          projectedSeries: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'].map(
            (day, i) => ({
              day,
              projectedDemand: 18 + i * 4,
              projectedBloodReserve: Math.max(0, totalBlood - i * 16),
              projectedIcuFree: Math.max(0, totalIcu - i * 2),
            })
          ),
          generatedAt: new Date().toISOString(),
        });
      }
    } catch {
      // ignore
    } finally {
      setForecastLoading(false);
    }
  };

  useEffect(() => {
    loadForecast(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backendConnected]);

  const metrics = useMemo(() => {
    const totalRequests = requests.length;
    const activeRequests = requests.filter(
      (request) =>
        request.status === 'Pending' ||
        request.status === 'Processing' ||
        request.status === 'Allocated'
    ).length;
    const completedRequests = requests.filter((request) => request.status === 'Completed').length;
    const criticalRequests = requests.filter(
      (request) => request.priority === 'Critical' && request.status !== 'Cancelled'
    ).length;
    const allocationRate =
      totalRequests === 0
        ? 0
        : Math.round(
            ((completedRequests +
              requests.filter((request) => request.status === 'Allocated').length) /
              totalRequests) *
              100
          );

    const averageDistance =
      allocationHistory.length === 0
        ? 0
        : allocationHistory.reduce((total, item) => total + item.distance, 0) /
          allocationHistory.length;
    const averageEta = Math.max(3, Math.round(averageDistance * 1.5 + 4));

    const statusData = [
      { name: 'Submitted', value: requests.filter((request) => request.status === 'Pending').length },
      { name: 'Processing', value: requests.filter((request) => request.status === 'Processing').length },
      { name: 'Hospital Assigned', value: requests.filter((request) => request.status === 'Allocated').length },
      { name: 'Completed', value: completedRequests },
      { name: 'Cancelled', value: requests.filter((request) => request.status === 'Cancelled').length },
    ];

    const resourceTotals = inventory.reduce<Record<string, number>>((totals, item) => {
      const key =
        item.category === 'Blood'
          ? 'Blood units'
          : item.category === 'ICU Beds'
          ? 'ICU beds'
          : item.category === 'Medicine'
          ? 'Medicine'
          : item.category === 'Oxygen'
          ? 'Oxygen'
          : item.category === 'Equipment'
          ? 'Equipment'
          : item.category === 'Ambulances'
          ? 'Ambulances'
          : item.category === 'Doctors'
          ? 'Doctors'
          : item.category;
      totals[key] = (totals[key] || 0) + item.stock;
      return totals;
    }, {});

    const resourceData = Object.entries(resourceTotals)
      .map(([name, value], index) => ({
        name,
        value,
        color: RESOURCE_COLORS[index % RESOURCE_COLORS.length],
      }))
      .filter((entry) => entry.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const capacityData = hospitals.map((hospital) => ({
      name: hospital.shortName || hospital.name,
      available: hospital.icuBeds.available,
      occupied: hospital.icuBeds.occupied,
      utilization: Math.round(
        ((hospital.icuBeds.total - hospital.icuBeds.available) / (hospital.icuBeds.total || 1)) *
          100
      ),
    }));

    const requestsByType = requests.reduce<Record<string, number>>((totals, request) => {
      totals[request.resourceType] = (totals[request.resourceType] || 0) + 1;
      return totals;
    }, {});
    const topResourceType =
      Object.entries(requestsByType).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None yet';

    const highestCapacityHospital = [...hospitals].sort(
      (a, b) => b.icuBeds.available - a.icuBeds.available
    )[0];

    const bloodInventory = inventory.filter((item) => item.category === 'Blood');
    const lowestBloodGroup = [...bloodInventory].sort((a, b) => a.stock - b.stock)[0];

    const adequateItems = inventory.filter((item) => item.status === 'Adequate').length;
    const lowItems = inventory.filter((item) => item.status === 'Low').length;
    const criticalItems = inventory.filter((item) => item.status === 'Critical').length;

    return {
      totalRequests,
      activeRequests,
      completedRequests,
      criticalRequests,
      allocationRate,
      averageDistance,
      averageEta,
      statusData,
      resourceData,
      capacityData,
      topResourceType,
      highestCapacityHospital,
      lowestBloodGroup,
      adequateItems,
      lowItems,
      criticalItems,
    };
  }, [requests, hospitals, inventory, allocationHistory]);

  const inventoryTotal = Math.max(
    metrics.adequateItems + metrics.lowItems + metrics.criticalItems,
    1
  );

  return (
    <div className="space-y-6 pb-16 animate-rise">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Live performance across requests, allocations, inventory, and capacity.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-500 shadow-editorial-sm self-start sm:self-auto">
          <BarChart3 className="h-3.5 w-3.5 text-slate-500" />
          Live
        </div>
      </div>

      {/* KPI cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total requests',
            value: metrics.totalRequests,
            hint: `${metrics.activeRequests} currently active`,
            icon: Activity,
            tone: 'bg-slate-100 text-slate-700',
          },
          {
            label: 'Allocation rate',
            value: `${metrics.allocationRate}%`,
            hint: 'Assigned or completed',
            icon: TrendingUp,
            tone: 'bg-emerald-50 text-emerald-700',
          },
          {
            label: 'Avg. response',
            value: `${metrics.averageEta}m`,
            hint: `${metrics.averageDistance.toFixed(1)} km average route`,
            icon: Clock,
            tone: 'bg-blue-50 text-blue-700',
          },
          {
            label: 'Critical load',
            value: metrics.criticalRequests,
            hint: 'Critical priority requests',
            icon: AlertTriangle,
            tone: 'bg-rose-50 text-rose-700',
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">{metric.label}</span>
                <div className={`h-8 w-8 rounded-full flex items-center justify-center ${metric.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950">
                  {metric.value}
                </p>
                <p className="text-[10px] text-slate-400 mt-1">{metric.hint}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Charts row */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
                <BarChart3 className="h-3.5 w-3.5" />
                Request pipeline
              </div>
              <h2 className="text-base font-semibold tracking-tight text-slate-950 mt-1">
                Requests by stage
              </h2>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              {metrics.totalRequests} total
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.statusData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#a3a3a3"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                  angle={-12}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  stroke="#a3a3a3"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid rgba(0,0,0,0.06)',
                    fontSize: '11px',
                  }}
                  cursor={{ fill: 'rgba(0,0,0,0.02)' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} name="Requests">
                  {metrics.statusData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-5 sm:p-6">
          <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
            <PieIcon className="h-3.5 w-3.5" />
            Resource mix
          </div>
          <h2 className="text-base font-semibold tracking-tight text-slate-950 mt-1">
            Stockpile composition
          </h2>

          <div className="h-56 w-full relative mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.resourceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={86}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {metrics.resourceData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [`${value} units`, 'Stock']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid rgba(0,0,0,0.06)',
                    fontSize: '11px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-2 border-t border-black/[0.04]">
            {metrics.resourceData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-[10px] text-slate-500 truncate">
                  {entry.name}: <strong className="text-slate-900">{entry.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-12 rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-400">
                <Building2 className="h-3.5 w-3.5" />
                Capacity utilization
              </div>
              <h2 className="text-base font-semibold tracking-tight text-slate-950 mt-1">
                ICU beds by hospital
              </h2>
            </div>
            <div className="flex items-center gap-4 text-[10px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-900" />
                Occupied
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Available
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.capacityData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="#a3a3a3"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  stroke="#737373"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  width={120}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '12px',
                    border: '1px solid rgba(0,0,0,0.06)',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="occupied" stackId="beds" fill="#171717" name="Occupied" radius={[0, 0, 0, 0]} />
                <Bar dataKey="available" stackId="beds" fill="#10b981" name="Available" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Insights + inventory health */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-950">
              Operational insights
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Signals generated from current network activity
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                icon: Package,
                label: 'Most requested resource',
                value: metrics.topResourceType,
                tone: 'bg-slate-100 text-slate-700',
              },
              {
                icon: BedDouble,
                label: 'Most available ICU capacity',
                value: metrics.highestCapacityHospital
                  ? `${metrics.highestCapacityHospital.shortName || metrics.highestCapacityHospital.name} · ${metrics.highestCapacityHospital.icuBeds.available} beds`
                  : 'No hospital data',
                tone: 'bg-emerald-50 text-emerald-700',
              },
              {
                icon: Droplet,
                label: 'Lowest blood group reserve',
                value: metrics.lowestBloodGroup
                  ? `${metrics.lowestBloodGroup.name} · ${metrics.lowestBloodGroup.stock} units`
                  : 'No blood data',
                tone: 'bg-rose-50 text-rose-700',
              },
              {
                icon: AlertTriangle,
                label: 'Active low-stock alerts',
                value: `${lowStockAlerts.length} resource lines below threshold`,
                tone: 'bg-amber-50 text-amber-700',
              },
            ].map((insight) => {
              const Icon = insight.icon;
              return (
                <div
                  key={insight.label}
                  className="flex items-center gap-3 rounded-xl border border-black/[0.04] bg-slate-50/50 px-3.5 py-3"
                >
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${insight.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-400">{insight.label}</p>
                    <p className="text-xs font-medium text-slate-900 truncate">
                      {insight.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-slate-950">
              Inventory health
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {inventory.length} tracked stockpile lines across {hospitals.length} facilities
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                label: 'Adequate',
                value: metrics.adequateItems,
                color: 'bg-emerald-500',
                tone: 'text-emerald-700',
              },
              {
                label: 'Low',
                value: metrics.lowItems,
                color: 'bg-amber-500',
                tone: 'text-amber-700',
              },
              {
                label: 'Critical',
                value: metrics.criticalItems,
                color: 'bg-rose-500',
                tone: 'text-rose-700',
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">{row.label}</span>
                  <span className={`font-medium ${row.tone}`}>
                    {row.value} of {inventory.length}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{ width: `${Math.round((row.value / inventoryTotal) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <div className="rounded-xl bg-slate-50 border border-black/[0.03] p-3">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mb-1" />
              <p className="text-lg font-semibold tracking-tight text-slate-950">
                {metrics.completedRequests}
              </p>
              <p className="text-[9px] text-slate-400">Completed requests</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-black/[0.03] p-3">
              <Activity className="h-3.5 w-3.5 text-blue-600 mb-1" />
              <p className="text-lg font-semibold tracking-tight text-slate-950">
                {metrics.activeRequests}
              </p>
              <p className="text-[9px] text-slate-400">Active in queue</p>
            </div>
          </div>
        </div>
      </section>

      {/* Demand & Shortage Forecasting (Slide 16 LATER + Groq AI) */}
      <section
        id="forecasting"
        className={`rounded-2xl bg-white border shadow-editorial-sm p-5 sm:p-6 space-y-5 ${
          initialFocusForecast ? 'border-emerald-300 ring-2 ring-emerald-500/15' : 'border-black/[0.04]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-700">
              <Sparkles className="h-3.5 w-3.5" />
              Demand & Shortage Forecasting · {forecast?.provider || 'Loading...'}
            </div>
            <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-950 mt-1">
              7-Day Reserve Projection & Stockout Risk
            </h2>
          </div>

          <button
            onClick={() => loadForecast(true)}
            disabled={forecastLoading}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs font-semibold self-start sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${forecastLoading ? 'animate-spin' : ''}`} />
            {forecastLoading ? 'Forecasting...' : 'Refresh Forecast'}
          </button>
        </div>

        {forecast && (
          <>
            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 space-y-2">
              <p className="text-xs font-medium text-slate-900">{forecast.executiveSummary}</p>
              <ul className="space-y-1 text-[11px] text-slate-600 list-disc list-inside">
                {forecast.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>

            <div className="grid lg:grid-cols-2 gap-6 items-start">
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={forecast.projectedSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="projectedBloodReserve"
                      name="Projected Blood Reserve"
                      stroke="#e11d48"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="projectedDemand"
                      name="Projected Demand"
                      stroke="#2563eb"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto border border-slate-100 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Facility</th>
                      <th className="px-3 py-2.5">Resource</th>
                      <th className="px-3 py-2.5">Stock</th>
                      <th className="px-3 py-2.5">Runway</th>
                      <th className="px-3 py-2.5">Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {forecast.atRiskItems.slice(0, 5).map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2 font-medium text-slate-800 truncate max-w-[140px]">
                          {item.hospitalName}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{item.resourceName}</td>
                        <td className="px-3 py-2 font-mono">{item.currentStock}</td>
                        <td className="px-3 py-2 font-mono">{item.daysRemaining}d</td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              item.riskLevel === 'Critical'
                                ? 'bg-rose-50 text-rose-700'
                                : item.riskLevel === 'Elevated'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {item.riskLevel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
