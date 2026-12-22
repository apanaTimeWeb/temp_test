'use client';
// RESPONSIBILITY: Render 6 security audit KPI metric cards (Login history, failed login, locked accounts, permission changes, exports, suspicious activity) with Cyber-Luxury styling.

import React from 'react';
import { ShieldCheck, ShieldAlert, Lock, UserCog, DownloadCloud, AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SecurityReportsKpiData } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';
import { formatSecurityNumber } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/utils/SuperadminAnalyticsSecurityReportsFormatters';

interface Props {
  kpis?: SecurityReportsKpiData;
}

export function SuperadminAnalyticsSecurityReportsKpiGrid({ kpis }: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_SECURITY_REPORTS');
  const data = kpis ?? {
    totalLogins: 0,
    failedLogins: 0,
    lockedAccounts: 0,
    permissionChanges: 0,
    dataExports: 0,
    suspiciousActivities: 0,
    threatDistribution: [],
  };

  const cards = [
    {
      title: t('KPI_LOGINS'),
      value: formatSecurityNumber(data.totalLogins),
      subtitle: t('KPI_LOGINS_SUB'),
      icon: ShieldCheck,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-success-bg border-border text-success-text shadow-card',
      valueColor: 'text-success-text',
      badgeStyle: 'text-success-text bg-success-bg border-border',
      dotColor: 'bg-success',
    },
    {
      title: t('KPI_FAILED'),
      value: formatSecurityNumber(data.failedLogins),
      subtitle: t('KPI_FAILED_SUB'),
      icon: ShieldAlert,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-warning-bg border-border text-warning-text shadow-card',
      valueColor: 'text-warning-text',
      badgeStyle: 'text-warning-text bg-warning-bg border-border',
      dotColor: 'bg-warning',
    },
    {
      title: t('KPI_LOCKED'),
      value: formatSecurityNumber(data.lockedAccounts),
      subtitle: t('KPI_LOCKED_SUB'),
      icon: Lock,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-danger-bg border-border text-danger-text shadow-card',
      valueColor: 'text-danger-text',
      badgeStyle: 'text-danger-text bg-danger-bg border-border',
      dotColor: 'bg-danger motion-safe:animate-pulse',
    },
    {
      title: t('KPI_PERMISSIONS'),
      value: formatSecurityNumber(data.permissionChanges),
      subtitle: t('KPI_PERMISSIONS_SUB'),
      icon: UserCog,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-purple-bg border-border text-purple-text shadow-card',
      valueColor: 'text-purple-text',
      badgeStyle: 'text-purple-text bg-purple-bg border-border',
      dotColor: 'bg-purple-text',
    },
    {
      title: t('KPI_EXPORTS'),
      value: formatSecurityNumber(data.dataExports),
      subtitle: t('KPI_EXPORTS_SUB'),
      icon: DownloadCloud,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-info-bg border-border text-info-text shadow-card',
      valueColor: 'text-info-text',
      badgeStyle: 'text-info-text bg-info-bg border-border',
      dotColor: 'bg-info',
    },
    {
      title: t('KPI_SUSPICIOUS'),
      value: formatSecurityNumber(data.suspiciousActivities),
      subtitle: t('KPI_SUSPICIOUS_SUB'),
      icon: AlertTriangle,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-danger-bg border-border text-danger-text shadow-card',
      valueColor: 'text-danger-text',
      badgeStyle: 'text-danger-text bg-danger-bg border-border',
      dotColor: 'bg-danger motion-safe:animate-pulse',
    },
  ];

  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5"
      data-testid="security-reports-kpi-grid"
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
