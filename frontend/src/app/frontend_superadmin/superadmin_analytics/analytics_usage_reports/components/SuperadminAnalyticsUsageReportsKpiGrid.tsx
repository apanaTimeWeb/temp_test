'use client';
// RESPONSIBILITY: Render 6 resource usage KPI metric cards (Members, staff, branches, storage, API calls, SMS/WhatsApp) with Cyber-Luxury styling.

import React from 'react';
import { Users, UserCheck, GitBranch, HardDrive, Cpu, MessageSquare } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { UsageReportsKpiData } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';
import { formatUsageNumber, formatStorageSize } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsFormatters';

interface Props {
  kpis?: UsageReportsKpiData;
}

export function SuperadminAnalyticsUsageReportsKpiGrid({ kpis }: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS');
  const locale = useLocale();
  const data = kpis ?? {
    totalMembers: 0,
    totalStaff: 0,
    activeBranches: 0,
    storageUsedGb: 0,
    storageQuotaGb: 0,
    apiCallsCount: 0,
    smsConsumed: 0,
    whatsappConsumed: 0,
    consumptionBreakdown: [],
  };

  const cards = [
    {
      title: t('KPI_MEMBERS'),
      value: formatUsageNumber(data.totalMembers, locale),
      subtitle: t('KPI_MEMBERS_SUB'),
      icon: Users,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-info-bg border-border text-info-text shadow-card',
      valueColor: 'text-info-text',
      badgeStyle: 'text-info-text bg-info-bg border-border',
      dotColor: 'bg-info',
    },
    {
      title: t('KPI_STAFF'),
      value: formatUsageNumber(data.totalStaff, locale),
      subtitle: t('KPI_STAFF_SUB'),
      icon: UserCheck,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-primary-subtle border-border text-primary-text shadow-card',
      valueColor: 'text-primary-text',
      badgeStyle: 'text-primary-text bg-primary-subtle border-border',
      dotColor: 'bg-primary',
    },
    {
      title: t('KPI_BRANCHES'),
      value: formatUsageNumber(data.activeBranches, locale),
      subtitle: t('KPI_BRANCHES_SUB'),
      icon: GitBranch,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-success-bg border-border text-success-text shadow-card',
      valueColor: 'text-success-text',
      badgeStyle: 'text-success-text bg-success-bg border-border',
      dotColor: 'bg-success motion-safe:animate-pulse',
    },
    {
      title: t('KPI_STORAGE'),
      value: formatStorageSize(data.storageUsedGb * 1024),
      subtitle: t('KPI_STORAGE_SUB', { quota: data.storageQuotaGb }),
      icon: HardDrive,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-purple-bg border-border text-purple-text shadow-card',
      valueColor: 'text-purple-text',
      badgeStyle: 'text-purple-text bg-purple-bg border-border',
      dotColor: 'bg-purple-text',
    },
    {
      title: t('KPI_API'),
      value: formatUsageNumber(data.apiCallsCount, locale),
      subtitle: t('KPI_API_SUB'),
      icon: Cpu,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-warning-bg border-border text-warning-text shadow-card',
      valueColor: 'text-warning-text',
      badgeStyle: 'text-warning-text bg-warning-bg border-border',
      dotColor: 'bg-warning',
    },
    {
      title: t('KPI_MESSAGING'),
      value: `${formatUsageNumber(data.smsConsumed, locale)} / ${formatUsageNumber(data.whatsappConsumed, locale)}`,
      subtitle: t('KPI_MESSAGING_SUB'),
      icon: MessageSquare,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-success-bg border-border text-success-text shadow-card',
      valueColor: 'text-success-text',
      badgeStyle: 'text-success-text bg-success-bg border-border',
      dotColor: 'bg-success motion-safe:animate-pulse',
    },
  ];

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5"
      data-testid="usage-reports-kpi-grid"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`group relative overflow-hidden p-4 rounded-2xl border flex flex-col justify-between motion-safe:transition-all motion-safe:duration-300 motion-safe:hover:scale-[1.01] ${card.cardBg}`}
          >
            <div className="relative flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                {card.title}
              </span>
              <div className={`p-2 rounded-xl border shrink-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 ${card.iconStyle}`}>
                <Icon size={16} strokeWidth={2.3} aria-hidden="true" />
              </div>
            </div>
            <div className="relative mt-2.5">
              <p className={`text-2xl font-black tracking-tight tabular-nums ${card.valueColor}`}>{card.value}</p>
              <div className="mt-2 flex items-center gap-1.5 text-xs">
                <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full px-2 py-0.5 border text-xs ${card.badgeStyle}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${card.dotColor}`} />
                  {card.subtitle}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
