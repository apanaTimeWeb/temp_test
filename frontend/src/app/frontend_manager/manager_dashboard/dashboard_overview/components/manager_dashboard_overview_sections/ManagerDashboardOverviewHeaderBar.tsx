'use client';
// RESPONSIBILITY: Render the dashboard overview header bar with quick actions, refresh control, and time-horizon filters.

import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { useManagerDashboardOverviewSessionProfile } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewSessionProfile';
import type { ManagerDashboardOverviewHeaderBarProps } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewComponentTypes';
import { displayValue } from '@/lib/display_value';
import { CalendarCheck, CalendarRange, Clock, IndianRupee, Loader2, Plus, QrCode, RotateCw, TrendingUp, UserPlus, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

const PERCENT_SCALE = 100;

export function ManagerDashboardOverviewHeaderBar({
  currentDateStr,
  isFetching,
  onRefresh,
  timeRange,
  onTimeRangeChange,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
  dateValidationError,
  todayIso,
  managerName: managerNameProp,
  liveHeadcount,
  totalCapacity,
}: ManagerDashboardOverviewHeaderBarProps) {
  const tManagerUi = useTranslations('manager.manager_dashboard.ui');
  const sessionProfile = useManagerDashboardOverviewSessionProfile();
  const managerName = managerNameProp || sessionProfile.managerName || tManagerUi('manager_dashboard');

  const hasCapacity = typeof liveHeadcount === 'number' && typeof totalCapacity === 'number' && totalCapacity > 0;
  const occupancyPct = hasCapacity ? Math.round((liveHeadcount / totalCapacity) * PERCENT_SCALE) : 0;

  return (
    <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-base space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-badge font-semibold bg-success-bg text-success-text border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
              {tManagerUi('live_operations_active')}
            </span>
            {hasCapacity && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-badge font-bold bg-primary-subtle text-primary-text border border-border">
                <Users size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
                <span>
                  {tManagerUi('in_hall_now')}{' '}
                  <strong>{tManagerUi('students_occupancy_full', { count: liveHeadcount, pct: occupancyPct })}</strong>
                </span>
              </span>
            )}
            {currentDateStr && (
              <span className="text-caption text-text-secondary">{displayValue(currentDateStr)}</span>
            )}
          </div>
          <h1 className="text-page-title font-extrabold tracking-tight text-text-primary">
            {tManagerUi('daily_operations_overview')}
          </h1>
          <p className="text-caption sm:text-body text-text-secondary">
            {tManagerUi('welcome_back_subtitle', { name: managerName })}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            className="inline-flex items-center justify-center gap-1.5 min-w-28 min-h-11 px-3 py-2 rounded-md border border-border bg-card text-caption font-semibold text-text-primary hover:bg-surface-hover hover:border-primary motion-safe:transition-colors motion-safe:duration-fast disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {isFetching ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <RotateCw size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
            )}
            <span>{isFetching ? tManagerUi('refreshing') : tManagerUi('refresh')}</span>
          </button>
          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.REPORTS}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2 rounded-md bg-primary text-on-primary text-caption font-bold hover:bg-primary-hover shadow-card motion-safe:transition-all motion-safe:duration-base cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tManagerUi('view_reports')}</span>
          </Link>
        </div>
      </div>

      <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <span className="text-caption font-bold uppercase tracking-wider text-text-secondary me-1">
            {tManagerUi('quick_actions')}
          </span>
          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.NEW_ADMISSION}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-caption font-bold shadow-card motion-safe:transition-all motion-safe:duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <UserPlus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tManagerUi('new_admission')}</span>
          </Link>
          <Link
            href={`${MANAGER_DASHBOARD_OVERVIEW_ROUTES.CRM_ENQUIRIES}?view=add`}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-md bg-info-bg text-info-text border border-border hover:bg-surface-hover text-caption font-semibold motion-safe:transition-all motion-safe:duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tManagerUi('new_enquiry')}</span>
          </Link>
          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.FINANCE_COLLECT_FEE}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-md bg-success-bg text-success-text border border-border hover:bg-surface-hover text-caption font-semibold motion-safe:transition-all motion-safe:duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <IndianRupee size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tManagerUi('collect_fee')}</span>
          </Link>
          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.ENGAGEMENT_ATTENDANCE}
            data-testid="manager_dashboard_overview-quick-attendance"
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-md bg-warning-bg text-warning-text border border-border hover:bg-surface-hover text-caption font-semibold motion-safe:transition-all motion-safe:duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <CalendarCheck size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tManagerUi('daily_attendance_quick')}</span>
          </Link>
          <Link
            href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.ENGAGEMENT_QR_SCANNER}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-md bg-purple-bg text-purple-text border border-border hover:bg-surface-hover text-caption font-semibold motion-safe:transition-all motion-safe:duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <QrCode size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tManagerUi('qr_scanner')}</span>
          </Link>
        </div>
      </div>

      <div className="pt-3 border-t border-border flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-caption font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <Clock size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          </span>
          <div
            role="group"
            aria-label={tManagerUi('filter_time_range')}
            className="inline-flex flex-wrap items-center rounded-md bg-surface-highlight border border-border p-1 gap-1"
          >
            {(
              [
                ['today', tManagerUi('period_today')],
                ['this_week', tManagerUi('period_this_week')],
                ['this_month', tManagerUi('period_this_month')],
                ['custom', tManagerUi('period_custom')],
              ] as const
            ).map(([rangeKey, label]) => (
              <button
                key={rangeKey}
                type="button"
                aria-pressed={timeRange === rangeKey}
                onClick={() => onTimeRangeChange(rangeKey)}
                className={`inline-flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-sm text-caption font-semibold motion-safe:transition-all motion-safe:duration-fast cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  timeRange === rangeKey
                    ? 'bg-primary text-on-primary shadow-card font-bold'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {rangeKey === 'custom' && <CalendarRange size={18} strokeWidth={2} aria-hidden="true" />}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {timeRange === 'custom' && (
          <div className="flex flex-col items-stretch sm:items-end gap-1.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-card border border-border p-1.5 rounded-md text-caption shadow-card">
              <input
                id="manager-dashboard-start-date"
                name="startDate"
                type="date"
                max={customEndDate && (!todayIso || customEndDate < todayIso) ? customEndDate : todayIso}
                aria-label={tManagerUi('filter_start_date')}
                aria-invalid={Boolean(dateValidationError)}
                aria-describedby={dateValidationError ? 'manager-dashboard-date-error' : undefined}
                value={customStartDate}
                onChange={(e) => onCustomStartDateChange(e.target.value)}
                className="min-h-11 rounded-sm bg-input border border-border-input px-2 py-1 text-caption text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <input
                id="manager-dashboard-end-date"
                name="endDate"
                type="date"
                min={customStartDate || undefined}
                max={todayIso}
                aria-label={tManagerUi('filter_end_date')}
                aria-invalid={Boolean(dateValidationError)}
                aria-describedby={dateValidationError ? 'manager-dashboard-date-error' : undefined}
                value={customEndDate}
                onChange={(e) => onCustomEndDateChange(e.target.value)}
                className="min-h-11 rounded-sm bg-input border border-border-input px-2 py-1 text-caption text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            {dateValidationError && (
              <p id="manager-dashboard-date-error" role="alert" className="text-badge font-semibold text-danger-text">
                {dateValidationError}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
