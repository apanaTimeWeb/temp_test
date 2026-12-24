'use client';
// RESPONSIBILITY: Render financial collection trends and plan-wise income breakdown.

import React from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { BillingRevenueTrendPoint, PlanWiseIncomeItem } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import { formatBillingCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFormatters';

interface Props {
  revenueTrend?: BillingRevenueTrendPoint[];
  planWiseIncome?: PlanWiseIncomeItem[];
  currency?: string;
}

export function SuperadminAnalyticsBillingReportsCharts({
  revenueTrend = [],
  planWiseIncome = [],
  currency = 'INR',
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_BILLING_REPORTS');
  const locale = useLocale();
  const maxCollected = Math.max(
    ...revenueTrend.flatMap((p) => [p.collectedMinor, p.pendingMinor]),
    1,
  );
  const topPlan = planWiseIncome.reduce<PlanWiseIncomeItem | null>(
    (best, cur) => (!best || cur.percentage > best.percentage ? cur : best),
    null
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* 1. Monthly Revenue Collection Trend */}
      <div className="lg:col-span-2 p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-text-primary tracking-tight">{t('CHART_TREND_TITLE')}</h3>
            <p className="text-xs text-text-secondary">{t('CHART_TREND_SUB')}</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-success shadow-card" />
              {t('CHART_COLLECTED')}
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-warning shadow-card" />
              {t('CHART_PENDING')}
            </span>
          </div>
        </div>

        <div className="h-52 flex items-end gap-2 sm:gap-4 pt-4 border-b border-border pb-2">
          {revenueTrend.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-text-secondary">
              {t('CHART_TREND_EMPTY')}
            </div>
          ) : (
            revenueTrend.map((point) => (
              <div key={point.period} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <div className="w-full flex justify-center items-end gap-1.5 h-full">
                  <div
                    className={`sa-h-${Math.max(0, Math.min(100, Math.round((point.collectedMinor / maxCollected) * 100)))} w-3 sm:w-5 rounded-t-md bg-success group-hover:brightness-125 motion-safe:transition-all shadow-card`}
                    title={t('CHART_TOOLTIP_COLLECTED', { amount: formatBillingCurrency(point.collectedMinor, currency, locale) })}
                  />
                  <div
                    className={`sa-h-${Math.max(0, Math.min(100, Math.round((point.pendingMinor / maxCollected) * 100)))} w-3 sm:w-5 rounded-t-md bg-warning group-hover:brightness-125 motion-safe:transition-all shadow-card`}
                    title={t('CHART_TOOLTIP_PENDING', { amount: formatBillingCurrency(point.pendingMinor, currency, locale) })}
                  />
                </div>
                <span className="text-xs text-text-secondary truncate w-full text-center font-mono">
                  {point.period}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Plan-Wise Income Breakdown */}
      <div className="p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-card">
        <div>
          <h3 className="text-sm font-bold text-text-primary tracking-tight">{t('CHART_PLAN_TITLE')}</h3>
          <p className="text-xs text-text-secondary">{t('CHART_PLAN_SUB')}</p>
        </div>

        <div className="my-3 space-y-3">
          {planWiseIncome.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              {t('CHART_PLAN_EMPTY')}
            </p>
          ) : (
            planWiseIncome.map((tier) => (
              <div key={tier.planName} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-text-primary">{tier.planName}</span>
                  <span className="text-success-text font-mono font-bold">
                    {formatBillingCurrency(tier.revenueMinor, currency, locale)} ({tier.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-input border border-border overflow-hidden">
                  <div
                    className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(tier.percentage)))} rounded-full bg-primary motion-safe:transition-all motion-safe:duration-500 shadow-card`}
                  />
                </div>
                <p className="text-xs text-text-secondary">{t('CHART_SUBSCRIBERS', { count: tier.subscriberCount })}</p>
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary border-t border-border pt-2 text-center font-medium">
          {topPlan
            ? t('CHART_TOP_PLAN', { plan: topPlan.planName, percentage: topPlan.percentage })
            : t('CHART_PLAN_FOOTER')}
        </p>
      </div>
    </div>
  );
}
