'use client';
// RESPONSIBILITY: Render financial collection trends and plan-wise income breakdown.

import React from 'react';
import type { BillingRevenueTrendPoint, PlanWiseIncomeItem } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/types/SuperadminAnalyticsBillingReportsTypes';
import { formatBillingCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/utils/SuperadminAnalyticsBillingReportsFormatters';

interface Props {
  revenueTrend?: BillingRevenueTrendPoint[];
  planWiseIncome?: PlanWiseIncomeItem[];
}

export function SuperadminAnalyticsBillingReportsCharts({
  revenueTrend = [],
  planWiseIncome = [],
}: Props) {
  const maxCollected = Math.max(...revenueTrend.map((p) => p.collectedMinor), 10000000);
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
            <h3 className="text-sm font-bold text-text-primary tracking-tight">Revenue Collection & Outstanding Trend</h3>
            <p className="text-xs text-text-secondary">Monthly cash collected vs pending receivables</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-success shadow-card" />
              Collected
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-warning shadow-card" />
              Pending
            </span>
          </div>
        </div>

        <div className="h-52 flex items-end gap-2 sm:gap-4 pt-4 border-b border-border pb-2">
          {revenueTrend.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-text-secondary">
              No revenue collection trend data for the selected filters.
            </div>
          ) : (
            revenueTrend.map((point) => (
              <div key={point.period} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <div className="w-full flex justify-center items-end gap-1.5 h-full">
                  <div
                    className={`sa-h-${Math.max(0, Math.min(100, Math.round((point.collectedMinor / maxCollected) * 100)))} w-3 sm:w-5 rounded-t-md bg-success group-hover:brightness-125 motion-safe:transition-all shadow-card`}
                    title={`Collected: ${formatBillingCurrency(point.collectedMinor)}`}
                  />
                  <div
                    className={`sa-h-${Math.max(0, Math.min(100, Math.round((point.pendingMinor / maxCollected) * 100)))} w-3 sm:w-5 rounded-t-md bg-warning group-hover:brightness-125 motion-safe:transition-all shadow-card`}
                    title={`Pending: ${formatBillingCurrency(point.pendingMinor)}`}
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
          <h3 className="text-sm font-bold text-text-primary tracking-tight">Plan-Wise Income Breakdown</h3>
          <p className="text-xs text-text-secondary">Revenue contribution per subscription tier</p>
        </div>

        <div className="my-3 space-y-3">
          {planWiseIncome.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No plan-wise revenue records for the selected filters.
            </p>
          ) : (
            planWiseIncome.map((tier) => (
              <div key={tier.planName} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-text-primary">{tier.planName}</span>
                  <span className="text-success-text font-mono font-bold">
                    {formatBillingCurrency(tier.revenueMinor)} ({tier.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-input border border-border overflow-hidden">
                  <div
                    className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(tier.percentage)))} rounded-full bg-primary motion-safe:transition-all motion-safe:duration-500 shadow-card`}
                  />
                </div>
                <p className="text-xs text-text-secondary">{tier.subscriberCount} active subscribers</p>
              </div>
            ))
          )}
        </div>

        <p className="text-xs text-text-secondary border-t border-border pt-2 text-center font-medium">
          {topPlan
            ? `${topPlan.planName} accounts generate ${topPlan.percentage}% of total SaaS revenue`
            : 'Plan revenue distribution updates from live billing data'}
        </p>
      </div>
    </div>
  );
}
