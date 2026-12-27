'use client';

import type { AdminPlansKpis } from '@/app/frontend_admin/admin_members/members_plans/api/admin_members_plans_api';
import { ADMIN_PLANS_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import type { AdminPlansPlan } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import { CheckCircle, Clock, Layers, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminMembersPlansKpiGridProps {
  plans: readonly AdminPlansPlan[];
  kpis?: AdminPlansKpis | null;
}

export function AdminMembersPlansKpiGrid({ plans, kpis }: AdminMembersPlansKpiGridProps) {
  const t = useTranslations('ADMIN_PLANS');
  const tOr = (key: string, fallback: string, values?: Record<string, string | number>) =>
    typeof t.has === 'function' && t.has(key) ? t(key, values) : fallback;
  const avgDays = typeof kpis?.avgDurationDays === 'number' && Number.isFinite(kpis.avgDurationDays)
    ? Math.round(kpis.avgDurationDays)
    : plans.length > 0
      ? Math.round(plans.reduce((a, b) => a + (b.durationDays || 30), 0) / plans.length)
      : 0;
  const hasAvgDuration = (typeof kpis?.avgDurationDays === 'number' && Number.isFinite(kpis.avgDurationDays)) || plans.length > 0;
  const inactiveCount = kpis?.inactivePlans ?? plans.filter((p) => p.status === ADMIN_PLANS_STATUS_VALUES[1]).length;
  const kpisList = [
    {
      label: tOr('KPI_TOTAL_PLANS', 'Total Plans'),
      value: kpis?.totalPlans ?? plans.length,
      icon: Layers,
      surfaceCls: 'admin-kpi-surface--info',
      iconBox: 'bg-info-bg border-info text-info-text',
      strokeColor: 'var(--chart-info)',
      badgeBg: 'border-info bg-info-bg text-info-text',
      trend: tOr('KPI_CATALOG_ACTIVE', 'Catalog Active'),
    },
    {
      label: tOr('KPI_ACTIVE_PLANS', 'Active Plans'),
      value: kpis?.activePlans ?? plans.filter((p) => p.status === ADMIN_PLANS_STATUS_VALUES[0]).length,
      icon: CheckCircle,
      surfaceCls: 'admin-kpi-surface--success',
      iconBox: 'bg-success-bg border-success text-success-text',
      strokeColor: 'var(--chart-success)',
      badgeBg: 'border-success bg-success-bg text-success-text',
      trend: inactiveCount > 0
        ? tOr('KPI_INACTIVE_COUNT', `${inactiveCount} Inactive`, { count: inactiveCount })
        : tOr('KPI_LIVE_FOR_STUDENTS', 'Live for Students'),
    },
    {
      label: tOr('KPI_AVG_DURATION', 'Avg Duration'),
      value: hasAvgDuration ? tOr('KPI_DAYS_VALUE', `${avgDays} Days`, { days: avgDays }) : '—',
      icon: Clock,
      surfaceCls: 'admin-kpi-surface--warning',
      iconBox: 'bg-warning-bg border-warning text-warning-text',
      strokeColor: 'var(--chart-warning)',
      badgeBg: 'border-warning bg-warning-bg text-warning-text',
      trend: tOr('KPI_STANDARD_TERM', 'Standard Term'),
    },
    {
      label: tOr('KPI_TOTAL_SUBSCRIBERS', 'Total Subscribers'),
      value: kpis?.totalSubscribers ?? plans.reduce((acc, p) => acc + (p.subscribers || 0), 0),
      icon: Users,
      surfaceCls: 'admin-kpi-surface--primary',
      iconBox: 'bg-purple-bg border-border text-purple-text',
      strokeColor: 'var(--chart-primary)',
      badgeBg: 'border-border bg-purple-bg text-purple-text',
      trend: tOr('KPI_ACTIVE_STUDENTS', 'Active Students'),
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpisList.map((kpi) => (
        <div
          key={kpi.label}
          className={`group relative overflow-hidden rounded-2xl border p-5 sm:p-6 shadow-card motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:scale-[1.01] ${kpi.surfaceCls}`}
        >
          <svg
            aria-hidden="true"
            className="absolute bottom-0 end-0 w-36 h-20 opacity-20 group-hover:opacity-35 pointer-events-none"
            viewBox="0 0 150 45"
          >
            <path d="M0,32 Q25,18 55,24 T95,14 T130,20 T150,8" fill="none" stroke={kpi.strokeColor} strokeWidth="3" strokeLinecap="round" />
          </svg>
          <div className="relative z-10 flex items-start justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-text-secondary">{kpi.label}</span>
            <div className={`p-2.5 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:group-hover:scale-110 shadow-card ${kpi.iconBox}`}>
              <kpi.icon size={18} strokeWidth={2.2} aria-hidden="true" />
            </div>
          </div>
          <div className="relative z-10 mt-3 sm:mt-4 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-text-primary tabular-nums">
            {kpi.value}
          </div>
          <div className="relative z-10 mt-3.5 pt-2.5 border-t border-border flex items-center gap-1.5">
            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-bold shadow-card ${kpi.badgeBg}`}>
              {kpi.trend}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
