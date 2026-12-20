'use client';
// RESPONSIBILITY: Render 6 financial KPI metric cards for Billing Reports with Cyber-Luxury styling.

import React from 'react';
import { IndianRupee, TrendingUp, Calendar, AlertCircle, XCircle, RotateCcw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { BillingReportsKpiData } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import { formatBillingCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFormatters';

interface Props {
  kpis?: BillingReportsKpiData;
  currency?: string;
}

export function SuperadminAnalyticsBillingReportsKpiGrid({ kpis, currency = 'INR' }: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_BILLING_REPORTS');
  const locale = useLocale();
  const data = kpis ?? {
    totalRevenueMinor: 0,
    mrrMinor: 0,
    yrrMinor: 0,
    pendingInvoicesCount: 0,
    pendingAmountMinor: 0,
    failedPaymentsCount: 0,
    failedAmountMinor: 0,
    refundsCount: 0,
    refundAmountMinor: 0,
    planWiseIncome: [],
  };

  const cards = [
    {
      title: t('KPI_GROSS_TITLE'),
      value: formatBillingCurrency(data.totalRevenueMinor, currency, locale),
      subtitle: t('KPI_GROSS_SUB'),
      icon: IndianRupee,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-success-bg border-border text-success-text shadow-card',
      valueColor: 'text-success-text',
      badgeStyle: 'text-success-text bg-success-bg border-border',
      dotColor: 'bg-success motion-safe:animate-pulse',
    },
    {
      title: t('KPI_MRR_TITLE'),
      value: formatBillingCurrency(data.mrrMinor, currency, locale),
      subtitle: t('KPI_MRR_SUB'),
      icon: TrendingUp,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-info-bg border-border text-info-text shadow-card',
      valueColor: 'text-info-text',
      badgeStyle: 'text-info-text bg-info-bg border-border',
      dotColor: 'bg-info',
    },
    {
      title: t('KPI_YRR_TITLE'),
      value: formatBillingCurrency(data.yrrMinor, currency, locale),
      subtitle: t('KPI_YRR_SUB'),
      icon: Calendar,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-primary-subtle border-border text-primary-text shadow-card',
      valueColor: 'text-primary-text',
      badgeStyle: 'text-primary-text bg-primary-subtle border-border',
      dotColor: 'bg-primary',
    },
    {
      title: t('KPI_PENDING_TITLE'),
      value: formatBillingCurrency(data.pendingAmountMinor, currency, locale),
      subtitle: t('KPI_PENDING_SUB', { count: data.pendingInvoicesCount }),
      icon: AlertCircle,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-warning-bg border-border text-warning-text shadow-card',
      valueColor: 'text-warning-text',
      badgeStyle: 'text-warning-text bg-warning-bg border-border',
      dotColor: 'bg-warning',
    },
    {
      title: t('KPI_FAILED_TITLE'),
      value: formatBillingCurrency(data.failedAmountMinor, currency, locale),
      subtitle: t('KPI_FAILED_SUB', { count: data.failedPaymentsCount }),
      icon: XCircle,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-danger-bg border-border text-danger-text shadow-card',
      valueColor: 'text-danger-text',
      badgeStyle: 'text-danger-text bg-danger-bg border-border',
      dotColor: 'bg-danger motion-safe:animate-pulse',
    },
    {
      title: t('KPI_REFUNDS_TITLE'),
      value: formatBillingCurrency(data.refundAmountMinor, currency, locale),
      subtitle: t('KPI_REFUNDS_SUB', { count: data.refundsCount }),
      icon: RotateCcw,
      cardBg: 'bg-card border-border hover:border-border-focus shadow-card',
      iconStyle: 'bg-purple-bg border-border text-purple-text shadow-card',
      valueColor: 'text-purple-text',
      badgeStyle: 'text-purple-text bg-purple-bg border-border',
      dotColor: 'bg-purple-text',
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
