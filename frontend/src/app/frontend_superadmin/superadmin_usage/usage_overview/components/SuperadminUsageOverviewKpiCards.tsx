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
  const storagePct = calculateUsagePercent(summary.totalStorageGbUsed, summary.totalStorageGbLimit);
  const smsPct = calculateUsagePercent(summary.totalSmsSent, summary.totalSmsLimit);
  const adminStaffUsed = summary.totalAdminsUsed + summary.totalStaffUsed;
  const adminStaffLimit = summary.totalAdminsLimit + summary.totalStaffLimit;
  const adminStaffPct = calculateUsagePercent(adminStaffUsed, adminStaffLimit);

  const kpis = [
    {
      id: 'branches',
      title: t('kpi_branches'),
      used: summary.totalBranchesUsed,
      limit: t('kpi_cap_suffix', { count: summary.totalBranchesLimit }),
      pct: branchPct,
      icon: Building2,
      border: 'border-info-border',
      bg: 'bg-card',
      iconTile: 'bg-info-bg border-info-border text-info-text',
      text: 'text-info-text',
      bar: 'bg-primary',
    },
    {
      id: 'admins_staff',
      title: t('kpi_admins_staff'),
      used: adminStaffUsed,
      limit: t('kpi_cap_suffix', { count: adminStaffLimit }),
      pct: adminStaffPct,
      icon: ShieldCheck,
      border: 'border-primary-border',
      bg: 'bg-card',
      iconTile: 'bg-primary-subtle border-primary-border text-primary-text',
      text: 'text-primary-text',
      bar: 'bg-primary',
    },
    {
      id: 'members',
      title: t('kpi_members'),
      used: (summary?.totalMembersUsed ?? 0).toLocaleString(),
      limit: (summary?.totalMembersLimit ?? 0).toLocaleString(),
      pct: memberPct,
      icon: Users,
      border: 'border-success-border',
      bg: 'bg-card',
      iconTile: 'bg-success-bg border-success-border text-success-text',
      text: 'text-success-text',
      bar: 'bg-primary',
    },
    {
      id: 'storage',
      title: t('kpi_storage'),
      used: `${summary.totalStorageGbUsed.toFixed(1)} GB`,
      limit: `${summary.totalStorageGbLimit} GB`,
      pct: storagePct,
      icon: HardDrive,
      border: 'border-primary-border',
      bg: 'bg-card',
      iconTile: 'bg-primary-subtle border-primary-border text-primary-text',
      text: 'text-primary-text',
      bar: 'bg-primary',
    },
    {
      id: 'comms',
      title: t('kpi_comms'),
      used: `${(summary?.totalSmsSent ?? 0).toLocaleString()} SMS`,
      limit: `${(summary?.totalWhatsappSent ?? 0).toLocaleString()} WA`,
      pct: smsPct,
      icon: MessageSquare,
      border: 'border-warning-border',
      bg: 'bg-card',
      iconTile: 'bg-warning-bg border-warning-border text-warning-text',
      text: 'text-warning-text',
      bar: 'bg-primary',
    },
    {
      id: 'apis_backups',
      title: t('kpi_apis_backups'),
      used: t('kpi_apis_suffix', { count: (summary.totalApiCallsMonthly / 1000).toFixed(0) }),
      limit: t('kpi_snapshots_suffix', { count: summary.totalBackupsHealthyCount }),
      pct: 100,
      pctLabel: t('kpi_healthy'),
      icon: Database,
      border: 'border-info-border',
      bg: 'bg-card',
      iconTile: 'bg-info-bg border-info-border text-info-text',
      text: 'text-info-text',
      bar: 'bg-primary',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div
            key={kpi.id}
            className={`p-3.5 rounded-2xl border ${kpi.border} ${kpi.bg} shadow-card flex flex-col justify-between space-y-2.5 motion-safe:transition-all hover:scale-[1.01]`}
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
                className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(kpi.pct)))} rounded-full motion-safe:transition-all motion-safe:duration-500 ${kpi.bar}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}