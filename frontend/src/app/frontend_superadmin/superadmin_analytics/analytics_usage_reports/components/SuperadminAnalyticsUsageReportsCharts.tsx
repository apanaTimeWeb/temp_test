'use client';
// RESPONSIBILITY: Render usage trend telemetry and quota utilization progress bars.

import React from 'react';
import type { UsageTrendPoint, UsageConsumptionBreakdown } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/types/SuperadminAnalyticsUsageReportsTypes';
import { formatUsageNumber } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/utils/SuperadminAnalyticsUsageReportsFormatters';

interface Props {
  usageTrends?: UsageTrendPoint[];
  consumptionBreakdown?: UsageConsumptionBreakdown[];
}

export function SuperadminAnalyticsUsageReportsCharts({
  usageTrends = [],
  consumptionBreakdown = [],
}: Props) {
  const maxApiCalls = Math.max(...usageTrends.map((t) => t.apiCalls), 1);
  const maxMessaging = Math.max(...usageTrends.map((t) => t.messagingCount), 1);

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      data-testid="usage-reports-charts"
    >
      {/* ── API & Storage Ingress Velocity ── */}
      <div className="lg:col-span-2 p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-text-primary tracking-tight">API & Data Ingress Trajectory</h3>
            <p className="text-xs text-text-secondary">Monthly API calls and messaging volume expansion</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-info" />
              API Requests
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-text" />
              Messaging Volume
            </span>
          </div>
        </div>

        <div className="space-y-3.5 pt-2">
          {usageTrends.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No API or messaging ingress trajectory for the selected period.
            </p>
          ) : (
            usageTrends.map((trend) => {
              const apiPercent = Math.min(100, Math.round((trend.apiCalls / maxApiCalls) * 100));
              const msgPercent = Math.min(100, Math.round((trend.messagingCount / maxMessaging) * 100));

              return (
                <div key={trend.period} className="space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1 text-xs">
                    <span className="font-semibold text-text-primary">{trend.period}</span>
                    <div className="flex flex-wrap gap-3 font-mono text-xs">
                      <span className="text-text-secondary">{formatUsageNumber(trend.apiCalls)} calls</span>
                      <span className="text-purple-text font-semibold">{formatUsageNumber(trend.messagingCount)} msgs</span>
                      <span className="text-info-text font-bold">{trend.storageGb} GB</span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full bg-input border border-border rounded-full overflow-hidden flex gap-1 p-0.5">
                    <div
                      className={`sa-w-${Math.max(0, Math.min(100, Math.round(apiPercent)))} h-full bg-info rounded-full motion-safe:transition-all motion-safe:duration-500`}
                    />
                    <div
                      className={`sa-w-${Math.max(0, Math.min(100, Math.round(msgPercent)))} h-full bg-primary rounded-full motion-safe:transition-all motion-safe:duration-500`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Resource Quota Consumption Breakdown ── */}
      <div className="p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-card">
        <div>
          <h3 className="text-sm font-bold text-text-primary tracking-tight">Platform Quota Consumption</h3>
          <p className="text-xs text-text-secondary">Active capacity consumption vs plan ceilings</p>
        </div>

        <div className="space-y-4 my-auto pt-3">
          {consumptionBreakdown.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No quota consumption breakdown available for the selected filters.
            </p>
          ) : (
            consumptionBreakdown.map((item) => {
              const isHigh = item.percentage >= 80;
              const isMid = item.percentage >= 50;
              const barClass = isHigh ? 'bg-danger' : isMid ? 'bg-warning' : 'bg-success';
              const textColor = isHigh ? 'text-danger-text' : isMid ? 'text-warning-text' : 'text-success-text';

              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span className="font-medium text-text-primary">{item.label}</span>
                    <span className={`font-bold font-mono shrink-0 ${textColor}`}>
                      {item.percentage}% ({formatUsageNumber(item.used)} / {formatUsageNumber(item.limit)} {item.unit})
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-input border border-border rounded-full overflow-hidden p-0.5">
                    <div
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(item.percentage)))} ${barClass} rounded-full motion-safe:transition-all motion-safe:duration-500`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="pt-3 border-t border-border text-xs text-text-secondary flex items-center justify-between font-medium">
          <span>Tenant Auto-scaling Threshold</span>
          <span className="font-semibold text-success-text font-mono">85% Capacity</span>
        </div>
      </div>
    </div>
  );
}
