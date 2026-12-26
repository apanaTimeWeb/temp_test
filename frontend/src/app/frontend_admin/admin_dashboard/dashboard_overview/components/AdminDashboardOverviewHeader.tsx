'use client';
// RESPONSIBILITY: Renders executive header banner, sync button, quick actions, and time-horizon filter bar for dashboard_overview.
import type { AdminDashboardTimeRange } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';
import { ADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import { Clock, CreditCard, LayoutGrid, Receipt, RefreshCw, Users, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export interface AdminDashboardOverviewHeaderProps {
  timeRange: AdminDashboardTimeRange;
  customStartDate: string;
  customEndDate: string;
  isCustomRangeInvalid: boolean;
  isSyncing: boolean;
  onSync: () => void;
  onTimeRangeChange: (range: AdminDashboardTimeRange) => void;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onClearCustomDates: () => void;
}

/**
 * Renders the executive header banner, quick navigation actions,
 * and URL-synced analytics time horizon controls with custom date validation feedback.
 */
export function AdminDashboardOverviewHeader({
  timeRange,
  customStartDate,
  customEndDate,
  isCustomRangeInvalid,
  isSyncing,
  onSync,
  onTimeRangeChange,
  onStartDateChange,
  onEndDateChange,
  onClearCustomDates,
}: AdminDashboardOverviewHeaderProps) {
  const t = useTranslations('ADMIN_DASHBOARD');
  const customDateErrorId = 'admin-dashboard-custom-date-error';
  const timeHorizonOptions: Array<{ id: AdminDashboardTimeRange; label: string }> = [
    { id: 'today', label: t('HORIZON_TODAY') },
    { id: 'this_week', label: t('HORIZON_THIS_WEEK') },
    { id: 'this_month', label: t('HORIZON_THIS_MONTH') },
    { id: 'custom', label: t('HORIZON_CUSTOM_RANGE') },
  ];

  return (
    <>
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-colors motion-safe:duration-base space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-text-primary break-words">
              {t('LIBRARY_OVERVIEW_TITLE')}
            </h1>
          </div>

          <div className="flex items-center flex-wrap gap-2.5 sm:self-start lg:self-center">
            <button
              type="button"
              onClick={onSync}
              disabled={isSyncing || isCustomRangeInvalid}
              data-testid="admin_dashboard_dashboard_overview-sync-button"
              className="inline-flex min-w-36 items-center justify-center gap-2 min-h-11 px-4 rounded-xl border border-border bg-primary-subtle text-xs font-bold text-primary-text hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast shadow-card disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              title={t('SYNC_CENTRAL_TITLE')}
            >
              <RefreshCw
                size={18}
                strokeWidth={2}
                className={isSyncing ? 'motion-safe:animate-spin motion-reduce:hidden text-primary-text shrink-0' : 'text-primary-text shrink-0'}
                aria-hidden="true"
              />
              <span>{isSyncing ? t('SYNCING_BTN') : t('SYNC_CENTRAL_BTN')}</span>
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-text-secondary me-1">
              {t('QUICK_ACTIONS_LABEL')}
            </span>
            <Link href={ADMIN_DASHBOARD_OVERVIEW_ROUTES.MEMBERS_DIRECTORY} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
              <Users size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{t('QUICK_MEMBERS')}</span>
            </Link>
            <Link href={ADMIN_DASHBOARD_OVERVIEW_ROUTES.SEATS_MATRIX} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-info-bg text-info-text border border-info hover:opacity-90 text-xs font-semibold motion-safe:transition-opacity motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
              <LayoutGrid size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{t('QUICK_SEAT_MATRIX')}</span>
            </Link>
            <Link href={ADMIN_DASHBOARD_OVERVIEW_ROUTES.FINANCE_PAYMENTS} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-success-bg text-success-text border border-success hover:opacity-90 text-xs font-semibold motion-safe:transition-opacity motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
              <CreditCard size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{t('QUICK_FINANCE')}</span>
            </Link>
            <Link href={ADMIN_DASHBOARD_OVERVIEW_ROUTES.ACCOUNTS_DAILY_SETTLEMENT} className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-purple-bg text-purple-text border border-border hover:opacity-90 text-xs font-semibold motion-safe:transition-opacity motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
              <Receipt size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{t('QUICK_SETTLEMENT')}</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-3.5 sm:p-4 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Clock size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-text-secondary break-words">
            {t('ANALYTICS_HORIZON_LABEL')}
          </span>
        </div>

        <div className="flex flex-col items-stretch md:items-end gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex bg-input p-1 rounded-xl border border-border flex-wrap gap-1">
              {timeHorizonOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={timeRange === opt.id}
                  onClick={() => onTimeRangeChange(opt.id)}
                  className={`min-h-11 px-3.5 py-1 text-xs font-bold rounded-lg motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                    timeRange === opt.id ? 'bg-primary text-on-primary shadow-card' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {timeRange === 'custom' && (
              <div className="flex items-center gap-2 flex-wrap text-xs bg-card p-1.5 rounded-xl border border-border">
                <label className="flex items-center gap-1.5 text-text-secondary">
                  <span className="text-xs font-semibold">{t('DATE_FROM')}</span>
                  <input
                    id="admin-dashboard-overview-startDate"
                    name="startDate"
                    required
                    type="date"
                    value={customStartDate}
                    aria-invalid={isCustomRangeInvalid ? 'true' : undefined}
                    aria-describedby={isCustomRangeInvalid ? customDateErrorId : undefined}
                    onChange={(e) => onStartDateChange(e.target.value)}
                    className={`min-h-11 px-2.5 py-1 bg-input border rounded-lg text-xs text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isCustomRangeInvalid ? 'border-danger-text' : 'border-border focus:border-border-focus'}`}
                  />
                </label>
                <label className="flex items-center gap-1.5 text-text-secondary">
                  <span className="text-xs font-semibold">{t('DATE_TO')}</span>
                  <input
                    id="admin-dashboard-overview-endDate"
                    name="endDate"
                    required
                    type="date"
                    value={customEndDate}
                    aria-invalid={isCustomRangeInvalid ? 'true' : undefined}
                    aria-describedby={isCustomRangeInvalid ? customDateErrorId : undefined}
                    onChange={(e) => onEndDateChange(e.target.value)}
                    className={`min-h-11 px-2.5 py-1 bg-input border rounded-lg text-xs text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${isCustomRangeInvalid ? 'border-danger-text' : 'border-border focus:border-border-focus'}`}
                  />
                </label>
                {(customStartDate || customEndDate) && (
                  <button
                    type="button"
                    onClick={onClearCustomDates}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center p-1 text-text-secondary hover:text-danger-text rounded motion-safe:transition-colors motion-safe:duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                    aria-label={t('CLEAR_CUSTOM_DATES')}
                    title={t('CLEAR_CUSTOM_DATES')}
                  >
                    <X size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>

          {isCustomRangeInvalid && (
            <p id={customDateErrorId} role="alert" className="text-xs font-medium text-danger-text">
              {t('CUSTOM_DATE_INVALID_RANGE')}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
