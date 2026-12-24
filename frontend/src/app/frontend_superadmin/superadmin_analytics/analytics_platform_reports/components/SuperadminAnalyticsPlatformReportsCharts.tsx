'use client';
// RESPONSIBILITY: Visual analytics charts for platform growth and status distributions.

import React from 'react';
import { useTranslations } from 'next-intl';
import type { PlatformGrowthTimelinePoint, PlatformStatusDistributionPoint } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/types/SuperadminAnalyticsPlatformReportsTypes';
import { PLATFORM_STATUS_COLORS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/constants/SuperadminAnalyticsPlatformReportsConstants';

interface Props {
  growthTimeline?: PlatformGrowthTimelinePoint[];
  statusDistribution?: PlatformStatusDistributionPoint[];
}

export function SuperadminAnalyticsPlatformReportsCharts({
  growthTimeline = [],
  statusDistribution = [],
}: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  const activeShare = statusDistribution.find((s) => s.status === 'ACTIVE')?.percentage;
  const maxLibs = Math.max(...growthTimeline.map((p) => p.newLibraries), 1);
  const maxBranches = Math.max(...growthTimeline.map((p) => p.newBranches), 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* 1. Growth Timeline Bar Chart */}
      <div className="lg:col-span-2 p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-text-primary">{t('CHART_GROWTH_TITLE')}</h3>
            <p className="text-xs text-text-secondary">{t('CHART_GROWTH_SUB')}</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-primary" /> {t('CHART_NEW_LIBS')}</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-info" /> {t('CHART_BRANCHES')}</span>
          </div>
        </div>

        <div className="h-52 flex items-end gap-2 sm:gap-4 pt-4 border-b border-border pb-2">
          {growthTimeline.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center text-xs text-text-secondary">
              {t('CHART_GROWTH_EMPTY')}
            </div>
          ) : (
            growthTimeline.map((point) => (
              <div key={point.period} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <div className="w-full flex justify-center items-end gap-1 h-full">
                  <div
                    className={`sa-h-${Math.max(0, Math.min(100, Math.round((point.newLibraries / maxLibs) * 100)))} w-3 sm:w-4 rounded-t-sm bg-primary motion-safe:transition-all`}
                    title={t('CHART_TOOLTIP_NEW_LIBS', { count: point.newLibraries })}
                  />
                  <div
                    className={`sa-h-${Math.max(0, Math.min(100, Math.round((point.newBranches / maxBranches) * 100)))} w-3 sm:w-4 rounded-t-sm bg-info motion-safe:transition-all`}
                    title={t('CHART_TOOLTIP_BRANCHES', { count: point.newBranches })}
                  />
                </div>
                <span className="text-xs text-text-secondary truncate w-full text-center">
                  {point.period}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Status Distribution */}
      <div className="p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shadow-card">
        <div>
          <h3 className="text-sm font-bold text-text-primary">{t('CHART_STATUS_TITLE')}</h3>
          <p className="text-xs text-text-secondary">{t('CHART_STATUS_SUB')}</p>
        </div>

        <div className="my-4 space-y-3">
          {statusDistribution.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              {t('CHART_STATUS_EMPTY')}
            </p>
          ) : (
            statusDistribution.map((item) => {
              const colorCfg = PLATFORM_STATUS_COLORS[item.status] ?? { bg: 'bg-input', text: 'text-text-secondary' };
              const barColor =
                item.status === 'ACTIVE'
                  ? 'bg-success'
                  : item.status === 'SUSPENDED'
                    ? 'bg-warning'
                    : item.status === 'CHURNED'
                      ? 'bg-danger'
                      : 'bg-text-disabled';
              const statusKeyMap: Readonly<Record<string, string>> = {
                ACTIVE: 'STATUS_LABEL_ACTIVE',
                SUSPENDED: 'STATUS_LABEL_SUSPENDED',
                INACTIVE: 'STATUS_LABEL_INACTIVE',
                CHURNED: 'STATUS_LABEL_CHURNED',
              };
              const statusKey = statusKeyMap[item.status];
              return (
                <div key={item.status} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className={`font-semibold ${colorCfg.text}`}>
                      {statusKey ? t(statusKey) : item.status}
                    </span>
                    <span className="text-text-secondary font-mono">{item.count} ({item.percentage}%)</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-input border border-border overflow-hidden">
                    <div
                      className={`h-full sa-w-${Math.max(0, Math.min(100, Math.round(item.percentage)))} rounded-full ${barColor}`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <p className="text-xs text-text-secondary border-t border-border pt-2 text-center">
          {activeShare !== undefined
            ? t('CHART_ACTIVE_HEALTH', { percentage: activeShare })
            : t('CHART_STATUS_FOOTER')}
        </p>
      </div>
    </div>
  );
}
