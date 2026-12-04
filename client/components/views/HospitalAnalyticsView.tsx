'use client';

import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
  TrendingUp,
} from 'lucide-react';
import { useMedAlloc } from '@/context/MedAllocContext';

const STATUS_COLORS: Record<string, string> = {
  Submitted: '#a3a3a3',
  Processing: '#f59e0b',
  'Hospital Assigned': '#3b82f6',
  Completed: '#10b981',
  Cancelled: '#f43f5e',
};

const RESOURCE_COLORS = ['#171717', '#10b981', '#3b82f6', '#f59e0b', '#a3a3a3', '#f43f5e'];

export function HospitalAnalyticsView() {
  const { requests, hospitals, inventory, allocationHistory, lowStockAlerts } = useMedAlloc();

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
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-neutral-950">
            Analytics
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-normal mt-1 max-w-2xl leading-relaxed">
            Operational telemetry across requests, allocations, inventory health, and hospital
            capacity. Calculated live from the current hospital workspace.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-black/[0.05] text-[11px] text-neutral-500 shadow-editorial-sm self-start sm:self-auto">
          <BarChart3 className="h-3.5 w-3.5 text-neutral-500" />
          Live workspace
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
            tone: 'bg-neutral-100 text-neutral-700',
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
                <span className="text-[11px] font-medium text-neutral-500">{metric.label}</span>
                <div className={`h-8 w-8 rounded-full flex items-center justify-center ${metric.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
                  {metric.value}
                </p>
                <p className="text-[10px] text-neutral-400 mt-1">{metric.hint}</p>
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
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                <BarChart3 className="h-3.5 w-3.5" />
                Request pipeline
              </div>
              <h2 className="text-base font-semibold tracking-tight text-neutral-950 mt-1">
                Requests by stage
              </h2>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">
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
          <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400">
            <PieIcon className="h-3.5 w-3.5" />
            Resource mix
          </div>
          <h2 className="text-base font-semibold tracking-tight text-neutral-950 mt-1">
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
                <span className="text-[10px] text-neutral-500 truncate">
                  {entry.name}: <strong className="text-neutral-900">{entry.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-12 rounded-2xl bg-white border border-black/[0.04] shadow-editorial-sm p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                <Building2 className="h-3.5 w-3.5" />
                Capacity utilization
              </div>
              <h2 className="text-base font-semibold tracking-tight text-neutral-950 mt-1">
                ICU beds by hospital
              </h2>
            </div>
            <div className="flex items-center gap-4 text-[10px] text-neutral-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-neutral-900" />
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
            <h2 className="text-base font-semibold tracking-tight text-neutral-950">
              Operational insights
            </h2>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Signals generated from the current local dataset
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                icon: Package,
                label: 'Most requested resource',
                value: metrics.topResourceType,
                tone: 'bg-neutral-100 text-neutral-700',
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
                  className="flex items-center gap-3 rounded-xl border border-black/[0.04] bg-neutral-50/50 px-3.5 py-3"
                >
                  <div
                    className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${insight.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] text-neutral-400">{insight.label}</p>
                    <p className="text-xs font-medium text-neutral-900 truncate">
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
            <h2 className="text-base font-semibold tracking-tight text-neutral-950">
              Inventory health
            </h2>
            <p className="text-[11px] text-neutral-400 mt-0.5">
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
                  <span className="text-neutral-500">{row.label}</span>
                  <span className={`font-medium ${row.tone}`}>
                    {row.value} of {inventory.length}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{ width: `${Math.round((row.value / inventoryTotal) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <div className="rounded-xl bg-neutral-50 border border-black/[0.03] p-3">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mb-1" />
              <p className="text-lg font-semibold tracking-tight text-neutral-950">
                {metrics.completedRequests}
              </p>
              <p className="text-[9px] text-neutral-400">Completed requests</p>
            </div>
            <div className="rounded-xl bg-neutral-50 border border-black/[0.03] p-3">
              <Activity className="h-3.5 w-3.5 text-blue-600 mb-1" />
              <p className="text-lg font-semibold tracking-tight text-neutral-950">
                {metrics.activeRequests}
              </p>
              <p className="text-[9px] text-neutral-400">Active in queue</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
