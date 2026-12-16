'use client';
// RESPONSIBILITY: Render security audit trend telemetry and threat category distribution.

import React from 'react';
import type { SecurityAuditTrendPoint, SecurityThreatDistributionItem } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/types/SuperadminAnalyticsSecurityReportsTypes';
import { formatSecurityNumber } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/utils/SuperadminAnalyticsSecurityReportsFormatters';

interface Props {
  auditTrends?: SecurityAuditTrendPoint[];
  threatDistribution?: SecurityThreatDistributionItem[];
}

export function SuperadminAnalyticsSecurityReportsCharts({
  auditTrends = [],
  threatDistribution = [],
}: Props) {
  const maxLogins = Math.max(...auditTrends.map((t) => t.successfulLogins), 1);
  const maxFailures = Math.max(...auditTrends.map((t) => t.failedLogins), 1);

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      data-testid="security-reports-charts"
    >
      {/* ── Daily Authentication Telemetry ── */}
      <div className="lg:col-span-2 p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-text-primary tracking-tight">Authentication & Threat Trajectory</h3>
            <p className="text-xs text-text-secondary">Authorized login volume vs security threats and anomalies</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-success" />
              Valid Logins
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-danger" />
              Failed / Threats
            </span>
          </div>
        </div>

        <div className="space-y-3.5 pt-2">
          {auditTrends.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No authentication trajectory records for the selected period.
            </p>
          ) : (
            auditTrends.map((trend) => {
              const successPercent = Math.min(100, Math.round((trend.successfulLogins / maxLogins) * 100));
              const failPercent = Math.min(100, Math.round((trend.failedLogins / maxFailures) * 100));

              return (
                <div key={trend.period} className="space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1 text-xs">
                    <span className="font-semibold text-text-primary">{trend.period}</span>
                    <div className="flex flex-wrap gap-3 font-mono text-xs">
                      <span className="text-success-text font-semibold">{formatSecurityNumber(trend.successfulLogins)} logins</span>
                      <span className="text-danger-text font-medium">{trend.failedLogins} failed</span>
                      <span className="text-warning-text font-bold">{trend.threatEvents} threats</span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full bg-input border border-border rounded-full overflow-hidden flex gap-1 p-0.5">
                    <div
                      className={`sa-w-${Math.max(0, Math.min(100, Math.round(successPercent)))} h-full bg-success rounded-full motion-safe:transition-all motion-safe:duration-500`}
                    />
                    <div
                      className={`sa-w-${Math.max(0, Math.min(100, Math.round(failPercent)))} h-full bg-danger rounded-full motion-safe:transition-all motion-safe:duration-500`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Threat Distribution Breakdown ── */}
      <div className="p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-card">
        <div>
          <h3 className="text-sm font-bold text-text-primary tracking-tight">Threat & Anomaly Distribution</h3>
          <p className="text-xs text-text-secondary">Classification of detected security events</p>
        </div>

        <div className="space-y-4 my-auto pt-3">
          {threatDistribution.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No threat distribution data for the selected filters.
            </p>
          ) : (
            threatDistribution.map((item) => {
              const isHigh = item.percentage >= 40;
              const barClass = isHigh ? 'bg-danger' : 'bg-warning';
              const textColor = isHigh ? 'text-danger-text' : 'text-warning-text';

              return (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs gap-2">
                    <span className="font-medium text-text-primary">{item.category}</span>
                    <span className={`font-bold font-mono shrink-0 ${textColor}`}>
                      {item.percentage}% ({item.count} events)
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
          <span>Real-time Sentinel Status</span>
          <span className="font-semibold text-success-text flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" />
            Shield Active
          </span>
        </div>
      </div>
    </div>
  );
}
