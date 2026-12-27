'use client';
// RESPONSIBILITY: Render the manager dashboard KPI stat cards grid with semantic status tokens and zero inline mock calculations.

import { ManagerDashboardOverviewEmptyState } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewEmptyState';
import {
  getManagerDashboardKpiRoute,
  getManagerDashboardKpiSubtitleKey,
  getManagerDashboardKpiTheme,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/constants/ManagerDashboardOverviewKpiThemes';
import type { ManagerDashboardOverviewKpiGridProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { getManagerDashboardTrendTone } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/ManagerDashboardOverviewTrend';
import { displayValue } from '@/lib/display_value';
import { Armchair, CalendarCheck, ChevronRight, Phone, TrendingDown, TrendingUp, Users, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useMemo } from 'react';

const iconMap: Record<string, LucideIcon> = {
  Users,
  CalendarCheck,
  Phone,
  Armchair,
};

export function ManagerDashboardOverviewKpiGrid({
  kpiData,
  timeRange = 'today',
  timeRangeLabel,
}: ManagerDashboardOverviewKpiGridProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');

  const periodBadgeLabel = useMemo(() => {
    if (timeRangeLabel) return timeRangeLabel;
    switch (timeRange) {
      case 'this_week':
        return tManagerUi('period_this_week');
      case 'this_month':
        return tManagerUi('period_this_month');
      case 'custom':
        return tManagerUi('period_custom');
      default:
        return tManagerUi('period_today');
    }
  }, [tManagerUi, timeRange, timeRangeLabel]);

  const localizeKnownTitle = (title: string) => {
    switch (title) {
      case 'Total Students':
      case 'Total Members':
        return tManagerUi('dashboard_kpi_total_students');
      case 'Expiring Members':
      case 'Expiring Soon':
      case 'Renewals Due':
        return tManagerUi('kpi_renewals_due');
      case 'Attendance Today':
      case 'Today Attendance':
      case 'Period Attendance':
        return timeRange === 'today'
          ? tManagerUi('dashboard_kpi_attendance_today')
          : tManagerUi('kpi_attendance_period', { period: periodBadgeLabel });
      case 'New Enquiries':
      case 'New Inquiries':
        return timeRange === 'today'
          ? tManagerUi('dashboard_kpi_new_enquiries')
          : tManagerUi('kpi_enquiries_period', { period: periodBadgeLabel });
      case 'Occupied Seats':
      case 'Seats Occupied':
        return tManagerUi('dashboard_kpi_occupied_seats');
      default:
        return title;
    }
  };

  if (!kpiData || kpiData.length === 0) {
    return (
      <ManagerDashboardOverviewEmptyState
        className="rounded-xl border border-border bg-card p-6 text-body text-text-secondary shadow-card"
        testId="manager-dashboard-kpi-empty"
      >
        {tManagerUi('no_dashboard_kpis_available')}
      </ManagerDashboardOverviewEmptyState>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpiData.map((kpi) => {
        const Icon = iconMap[kpi.icon];
        const tone = getManagerDashboardTrendTone(kpi.trend);
        const route = getManagerDashboardKpiRoute(kpi.title);
        const theme = getManagerDashboardKpiTheme(kpi.title);
        const subtitleKey = getManagerDashboardKpiSubtitleKey(kpi, timeRange);
        const isLiveSnapshotKpi =
          kpi.title === 'Total Students' ||
          kpi.title === 'Total Members' ||
          kpi.title === 'New Enquiries' ||
          kpi.title === 'New Inquiries' ||
          kpi.title === 'Occupied Seats' ||
          kpi.title === 'Seats Occupied';
        const cardBadgeLabel = isLiveSnapshotKpi ? tManagerUi('badge_live') : periodBadgeLabel;

        return (
          <Link
            key={kpi.title}
            href={route}
            className={`group relative flex flex-col justify-between p-5 rounded-xl border motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 cursor-pointer overflow-hidden text-inherit no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${theme.cardBg}`}
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <div className={`w-11 h-11 rounded-lg border flex items-center justify-center font-bold motion-safe:transition-transform motion-safe:duration-fast motion-safe:group-hover:scale-105 ${theme.iconBox}`}>
                  {Icon && <Icon size={18} strokeWidth={2} aria-hidden="true" />}
                </div>

                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-badge font-semibold border border-border ${
                    tone === 'up'
                      ? 'bg-success-bg text-success-text'
                      : tone === 'down'
                        ? 'bg-danger-bg text-danger-text'
                        : 'bg-surface-highlight text-text-secondary'
                  }`}
                >
                  {tone === 'up' && <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />}
                  {tone === 'down' && <TrendingDown size={18} strokeWidth={2} aria-hidden="true" />}
                  <span>{displayValue(kpi.trend)}</span>
                </span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-badge font-semibold uppercase tracking-wider ${theme.titleColor}`}>
                    {localizeKnownTitle(kpi.title)}
                  </p>
                  <span className={`text-badge font-semibold px-2 py-0.5 rounded-full border ${theme.badge}`}>
                    {cardBadgeLabel}
                  </span>
                </div>
                <p className={`mt-1 text-kpi font-bold tracking-tight ${theme.valColor}`}>
                  {displayValue(kpi.value)}
                </p>
                <p className={`mt-1 text-caption ${theme.textMuted}`}>
                  {subtitleKey ? tManagerUi(subtitleKey) : (kpi.trend || tManagerUi('badge_live'))}
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-4 pt-3 border-t border-border flex items-center justify-between text-caption font-semibold">
              <span className={theme.accent}>{tManagerUi('view_details')}</span>
              <ChevronRight size={18} strokeWidth={2} className={theme.accent} aria-hidden="true" />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
