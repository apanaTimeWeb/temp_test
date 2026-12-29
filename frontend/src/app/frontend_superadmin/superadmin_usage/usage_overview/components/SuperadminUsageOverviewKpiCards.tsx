// RESPONSIBILITY: Render system aggregate KPI meters across all 12 resources for SuperAdmin overview.
'use client';

import React from 'react';
import { Building2, Users, HardDrive, MessageSquare, Database, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SystemUsageAggregates } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/types/SuperadminUsageOverviewTypes';
import { calculateUsagePercent } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/utils/SuperadminUsageOverviewFormatters';

interface SuperadminUsageOverviewKpiCardsProps {
  summary?: SystemUsageAggregates;
}

export function SuperadminUsageOverviewKpiCards({ summary }: SuperadminUsageOverviewKpiCardsProps) {
  const t = useTranslations('SUPERADMIN_USAGE_OVERVIEW');
  if (!summary) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-28 rounded-2xl border border-border bg-card motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  const branchPct = calculateUsagePercent(summary.totalBranchesUsed, summary.totalBranchesLimit);
  const memberPct = calculateUsagePercent(summary.totalMembersUsed, summary.totalMembersLimit);
  const adminStaffUsed = summary.totalAdminsUsed + summary.totalStaffUsed;
  const adminStaffLimit = summary.totalAdminsLimit + summary.totalStaffLimit;
  const adminStaffPct = calculateUsagePercent(adminStaffUsed, adminStaffLimit);
  const seatsUsed = summary.totalSeatsUsed ?? 0;
  const seatsLimit = summary.totalSeatsLimit ?? 0;
  const lockersUsed = summary.totalLockersUsed ?? 0;
  const lockersLimit = summary.totalLockersLimit ?? 0;
  const seatsLockersPct = calculateUsagePercent(seatsUsed + lockersUsed, seatsLimit + lockersLimit);

  const kpis = [
    {
      id: 'branches',
      title: t('kpi_branches'),
      used: summary.totalBranchesUsed,
      limit: summary.totalBranchesLimit > 0 ? t('kpi_cap_suffix', { count: summary.totalBranchesLimit }) : t('kpi_unlimited'),
      pct: branchPct,
      pctLabel: summary.totalBranchesLimit > 0 ? `${branchPct}%` : '—',
      icon: Building2,
      border: 'border-info', bg: 'bg-card', iconTile: 'bg-info-bg border-info text-info-text', text: 'text-info-text', bar: 'bg-primary',
    },
    {
      id: 'admins_staff',
      title: t('kpi_admins_staff'),
      used: adminStaffUsed,
      limit: adminStaffLimit > 0 ? t('kpi_cap_suffix', { count: adminStaffLimit }) : t('kpi_unlimited'),
      pct: adminStaffPct,
      pctLabel: adminStaffLimit > 0 ? `${adminStaffPct}%` : '—',
      icon: ShieldCheck,
      border: 'border-primary', bg: 'bg-card', iconTile: 'bg-primary-subtle border-primary text-primary-text', text: 'text-primary-text', bar: 'bg-primary',
    },
    {
      id: 'members',
      title: t('kpi_members'),
      used: (summary?.totalMembersUsed ?? 0).toLocaleString(),
      limit: summary.totalMembersLimit > 0 ? (summary?.totalMembersLimit ?? 0).toLocaleString() : t('kpi_unlimited'),
      pct: memberPct,
      pctLabel: summary.totalMembersLimit > 0 ? `${memberPct}%` : '—',
      icon: Users,
      border: 'border-success', bg: 'bg-card', iconTile: 'bg-success-bg border-success text-success-text', text: 'text-success-text', bar: 'bg-primary',
    },
    {
      id: 'seats_lockers',
      title: t('kpi_seats_lockers'),
      used: `${seatsUsed.toLocaleString()}S`,
      limit: `${lockersUsed.toLocaleString()}L`,
      pct: seatsLockersPct,
      pctLabel: seatsLimit + lockersLimit > 0 ? `${seatsLockersPct}%` : '—',
      icon: Database,
      border: 'border-info', bg: 'bg-card', iconTile: 'bg-info-bg border-info text-info-text', text: 'text-info-text', bar: 'bg-primary',
    },
    {
      id: 'storage',
      title: t('kpi_storage'),
      used: `${summary.totalStorageGbUsed ?? 0} GB`,
      limit: summary.totalStorageGbLimit > 0 ? `${summary.totalStorageGbLimit} GB` : t('kpi_unmetered'),
      pct: 0,
      pctLabel: '—',
      icon: HardDrive,
      border: 'border-primary', bg: 'bg-card', iconTile: 'bg-primary-subtle border-primary text-primary-text', text: 'text-primary-text', bar: 'bg-primary',
    },
    {
      id: 'comms',
      title: t('kpi_comms'),
      used: `${(summary?.totalSmsLimit ?? 0).toLocaleString()} SMS`,
      limit: `${(summary?.totalWhatsappLimit ?? 0).toLocaleString()} WA`,
      pct: 0,
      pctLabel: '—',
      icon: MessageSquare,
      border: 'border-warning', bg: 'bg-card', iconTile: 'bg-warning-bg border-warning text-warning-text', text: 'text-warning-text', bar: 'bg-primary',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div
            key={kpi.id}
            className={`p-3.5 rounded-2xl border ${kpi.border} ${kpi.bg} shadow-sm flex flex-col justify-between space-y-2.5 motion-safe:transition-all hover:scale-[1.01]`}
          >
            {/* Top row: Icon + Title + Percentage */}
            <div className="flex items-center justify-between text-xs">
              <span className={`font-bold flex items-center gap-1.5 ${kpi.text} truncate`}>
                <span className={`p-1 rounded-lg border ${kpi.iconTile} shrink-0`}>
                  <Icon className="h-3 w-3" aria-hidden="true" />
                </span>
                <span className="truncate">{kpi.title}</span>
              </span>
              <span className="font-mono text-xs font-bold text-text-secondary shrink-0 ml-1">
                {kpi.pctLabel ?? `${kpi.pct}%`}
              </span>
            </div>

            {/* Middle row: Large Metric Value */}
            <div className="text-base sm:text-lg font-black text-text-primary tracking-tight truncate">
              {kpi.used} <span className="text-xs font-normal text-text-secondary">/ {kpi.limit}</span>
            </div>

            {/* Bottom row: Styled Progress Bar */}
            <div className="w-full bg-surface border border-border h-1.5 rounded-full overflow-hidden">
              <div
                role="progressbar"
                aria-valuenow={Math.max(0, Math.min(100, Math.round(kpi.pct)))}
                aria-valuemin={0}
                aria-valuemax={100}
                className={`h-full rounded-full motion-safe:transition-all motion-safe:duration-500 ${kpi.bar}`}
                style={{ width: `${Math.max(0, Math.min(100, Math.round(kpi.pct)))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}