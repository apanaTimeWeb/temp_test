'use client';
// RESPONSIBILITY: Render KPI metric stat cards for Platform Reports overview with Cyber-Luxury styling.

import React from 'react';
import { Building2, GitBranch, ShieldCheck, TrendingUp, UserPlus, UserX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PlatformReportsKpiData } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import { formatPlatformReportNumber, formatPlatformReportPercent } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/utils/SuperadminAnalyticsPlatformReportsFormatters';

interface Props {
  kpis?: PlatformReportsKpiData;
}

export function SuperadminAnalyticsPlatformReportsKpiGrid({ kpis }: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  const data = kpis ?? {
    totalLibraries: 0,
    totalBranches: 0,
    activeAccounts: 0,
    activeAccountsRate: 0,
    growthRate: 0,
    accountCreations: 0,
    accountCancellations: 0,
    churnRate: 0,
  };

  const cards = [
    {
      title: t('KPI_TOTAL_LIBS'),
      value: formatPlatformReportNumber(data.totalLibraries),
      subtitle: t('KPI_TOTAL_LIBS_SUB'),
      icon: Building2,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-info-bg border-border text-info-text shadow-card',
      valueColor: 'text-info-text',
      badgeStyle: 'text-info-text bg-info-bg border-border',
      dotColor: 'bg-info',
    },
    {
      title: t('KPI_TOTAL_BRANCHES'),
      value: formatPlatformReportNumber(data.totalBranches),
      subtitle: t('KPI_TOTAL_BRANCHES_SUB'),
      icon: GitBranch,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-primary-subtle border-border text-primary-text shadow-card',
      valueColor: 'text-primary-text',
      badgeStyle: 'text-primary-text bg-primary-subtle border-border',
      dotColor: 'bg-primary',
    },
    {
      title: t('KPI_ACTIVE_ACCOUNTS'),
      value: formatPlatformReportNumber(data.activeAccounts),
      subtitle: t('KPI_ACTIVE_ACCOUNTS_SUB', { rate: data.activeAccountsRate }),
      icon: ShieldCheck,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-success-bg border-border text-success-text shadow-card',
      valueColor: 'text-success-text',
      badgeStyle: 'text-success-text bg-success-bg border-border',
      dotColor: 'bg-success motion-safe:animate-pulse',
    },
    {
      title: t('KPI_GROWTH'),
      value: formatPlatformReportPercent(data.growthRate),
      subtitle: t('KPI_GROWTH_SUB'),
      icon: TrendingUp,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-warning-bg border-border text-warning-text shadow-card',
      valueColor: 'text-warning-text',
      badgeStyle: 'text-warning-text bg-warning-bg border-border',
      dotColor: 'bg-warning',
    },
    {
      title: t('KPI_CREATIONS'),
      value: `+${formatPlatformReportNumber(data.accountCreations)}`,
      subtitle: t('KPI_CREATIONS_SUB'),
      icon: UserPlus,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-purple-bg border-border text-purple-text shadow-card',
      valueColor: 'text-purple-text',
      badgeStyle: 'text-purple-text bg-purple-bg border-border',
      dotColor: 'bg-purple-text',
    },
    {
      title: t('KPI_CANCELLATIONS'),
      value: `${formatPlatformReportNumber(data.accountCancellations)}`,
      subtitle: t('KPI_CANCELLATIONS_SUB', { rate: data.churnRate }),
      icon: UserX,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-danger-bg border-border text-danger-text shadow-card',
      valueColor: 'text-danger-text',
      badgeStyle: 'text-danger-text bg-danger-bg border-border',
      dotColor: 'bg-danger',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.title}
            className={`group relative overflow-hidden p-4 rounded-2xl border flex flex-col justify-between motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] ${c.cardBg}`}
          >
            <div className="relative flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                {c.title}
              </span>
              <div className={`p-2 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 ${c.iconStyle}`}>
                <Icon size={16} strokeWidth={2.3} aria-hidden="true" />
              </div>
            </div>
            <div className="relative mt-2.5">
              <p className={`text-2xl font-black tracking-tight tabular-nums ${c.valueColor}`}>{c.value}</p>
              <div className="mt-2 flex items-center gap-1.5 text-xs">
                <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full px-2 py-0.5 border text-xs ${c.badgeStyle}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${c.dotColor}`} />
                  {c.subtitle}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
