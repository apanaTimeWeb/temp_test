'use client';
// RESPONSIBILITY: Render security audit trend telemetry and threat category distribution.

import React from 'react';
import { useTranslations } from 'next-intl';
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
  const t = useTranslations('SUPERADMIN_ANALYTICS_SECURITY_REPORTS');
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
            <h3 className="text-sm font-bold text-text-primary tracking-tight">{t('CHART_TREND_TITLE')}</h3>
            <p className="text-xs text-text-secondary">{t('CHART_TREND_SUB')}</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-success" />
              {t('CHART_VALID_LOGINS')}
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-danger" />
              {t('CHART_FAILED_THREATS')}
            </span>
          </div>
        </div>

        <div className="space-y-3.5 pt-2">
          {auditTrends.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              {t('CHART_TREND_EMPTY')}
            </p>
          ) : (
            auditTrends.map((trend) => {
              const successPercent = Math.min(100, Math.round((trend.successfulLogins / maxLogins) * 100));
              const failPercent = Math.min(100, Math.round((trend.failedLogins / maxFailures) * 100));

              return (
                <div key={trend.period} className="space-y-1.5">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-1 text-xs">
                    <span className="font-semibold text-text-primary">{trend.period}</span>
                    <div className="flex flex-wrap gap-3 font-mono text-xs tabular-nums">
                      <span className="text-success-text font-semibold">{t('CHART_LOGINS_COUNT', { count: formatSecurityNumber(trend.successfulLogins) })}</span>
                      <span className="text-danger-text font-medium">{t('CHART_FAILED_COUNT', { count: trend.failedLogins })}</span>
                      <span className="text-warning-text font-bold">{t('CHART_THREATS_COUNT', { count: trend.threatEvents })}</span>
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
          <h3 className="text-sm font-bold text-text-primary tracking-tight">{t('CHART_DIST_TITLE')}</h3>
          <p className="text-xs text-text-secondary">{t('CHART_DIST_SUB')}</p>
        </div>

        <div className="space-y-4 my-auto pt-3">
          {threatDistribution.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              {t('CHART_DIST_EMPTY')}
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
                    <span className={`font-bold font-mono tabular-nums shrink-0 ${textColor}`}>
                      {t('CHART_DIST_VALUE', { percentage: item.percentage, count: item.count })}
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
          <span>{t('CHART_SENTINEL_LABEL')}</span>
          <span className="font-semibold text-success-text flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" />
            {t('CHART_SHIELD_ACTIVE')}
          </span>
        </div>
      </div>
    </div>
  );
}
