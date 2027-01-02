'use client';
// RESPONSIBILITY: Render reports page header bar, export/print actions, and URL-synced date range controls.

import { MANAGER_REPORTS_DATE_RANGES } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/constants/ManagerDashboardReportsConstants';
import type { ManagerDashboardReportsDateRange } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { CalendarRange, Clock, Download, Loader2, Printer, RotateCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerDashboardReportsHeaderProps {
  dateRange: ManagerDashboardReportsDateRange;
  isCustomMode: boolean;
  customStartDate: string;
  customEndDate: string;
  dateValidationError?: string | null;
  todayIso?: string;
  canExport?: boolean;
  isFetching: boolean;
  onRefresh: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
  onUpdateParams: (updates: Record<string, string | undefined>) => void;
}

export function ManagerDashboardReportsHeader({
  dateRange,
  isCustomMode,
  customStartDate,
  customEndDate,
  dateValidationError,
  todayIso,
  canExport = true,
  isFetching,
  onRefresh,
  onExportCsv,
  onPrint,
  onUpdateParams,
}: ManagerDashboardReportsHeaderProps) {
  const tManagerUi = useTranslations('manager.manager_reports.ui');

  return (
    <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-200">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-badge font-semibold bg-success-bg text-success-text border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
              {tManagerUi('live_analytics_active')}
            </span>
          </div>
          <h1 className="text-page-title font-extrabold tracking-tight text-text-primary">
            {tManagerUi('reports_page_title')}
          </h1>
          <p className="text-caption sm:text-body text-text-secondary">
            {tManagerUi('reports_page_subtitle')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0 mgr-reports-no-print">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            className="inline-flex items-center justify-center gap-1.5 min-w-28 min-h-11 px-3 py-2 rounded-md border border-border bg-card text-caption font-semibold text-text-primary hover:bg-surface-hover hover:border-primary motion-safe:transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {isFetching ? (
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <RotateCw size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
            )}
            <span>{isFetching ? tManagerUi('refreshing') : tManagerUi('refresh')}</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={!canExport}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-md bg-card border border-border hover:border-primary text-text-primary text-caption font-bold hover:bg-surface-hover shadow-card motion-safe:transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Download size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
            <span>{tManagerUi('export_csv')}</span>
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-caption font-bold shadow-card motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tManagerUi('print_export_pdf')}</span>
          </button>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-border flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-caption font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
            <Clock size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
            {tManagerUi('date_range')}:
          </span>
          <div
            role="group"
            aria-label={tManagerUi('date_range')}
            className="inline-flex flex-wrap items-center rounded-md bg-surface-highlight border border-border p-1 gap-1"
          >
            {MANAGER_REPORTS_DATE_RANGES.map((range) => {
              const isSelected = !isCustomMode && dateRange === range;
              const label =
                range === 'This Week'
                  ? tManagerUi('range_this_week')
                  : range === 'This Month'
                    ? tManagerUi('range_this_month')
                    : tManagerUi('range_last_30_days');
              return (
                <button
                  key={range}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    onUpdateParams({
                      range,
                      mode: undefined,
                      startDate: undefined,
                      endDate: undefined,
                    })
                  }
                  className={`min-h-11 px-3 py-1.5 rounded-sm text-caption font-semibold motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    isSelected
                      ? 'bg-primary text-on-primary shadow-card font-bold'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {label}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={isCustomMode}
              onClick={() => {
                const defaultDate =
                  todayIso || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
                onUpdateParams({
                  mode: 'custom',
                  startDate: customStartDate || defaultDate,
                  endDate: customEndDate || defaultDate,
                });
              }}
              className={`min-h-11 px-3 py-1.5 rounded-sm text-caption font-semibold motion-safe:transition-all cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                isCustomMode
                  ? 'bg-primary text-on-primary shadow-card font-bold'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              }`}
            >
              <CalendarRange size={18} strokeWidth={2} aria-hidden="true" />
              <span>{tManagerUi('custom_range')}</span>
            </button>
          </div>
        </div>

        {isCustomMode ? (
          <div className="flex flex-col items-stretch sm:items-end gap-1.5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-card border border-border p-1.5 rounded-md text-caption shadow-card">
              <label htmlFor="manager-reports-start-date" className="text-text-secondary font-medium ps-1">{tManagerUi('date_from')}</label>
              <input
                id="manager-reports-start-date"
                name="startDate"
                type="date"
                max={customEndDate && (!todayIso || customEndDate < todayIso) ? customEndDate : todayIso}
                aria-label={tManagerUi('date_from')}
                aria-invalid={Boolean(dateValidationError)}
                aria-describedby={dateValidationError ? 'manager-reports-date-error' : undefined}
                value={customStartDate}
                onChange={(e) => onUpdateParams({ startDate: e.target.value || undefined })}
                className="min-h-11 rounded-sm bg-input border border-border-input px-2 py-1 text-caption text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <label htmlFor="manager-reports-end-date" className="text-text-secondary font-medium">{tManagerUi('date_to')}</label>
              <input
                id="manager-reports-end-date"
                name="endDate"
                type="date"
                min={customStartDate || undefined}
                max={todayIso}
                aria-label={tManagerUi('date_to')}
                aria-invalid={Boolean(dateValidationError)}
                aria-describedby={dateValidationError ? 'manager-reports-date-error' : undefined}
                value={customEndDate}
                onChange={(e) => onUpdateParams({ endDate: e.target.value || undefined })}
                className="min-h-11 rounded-sm bg-input border border-border-input px-2 py-1 text-caption text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            {dateValidationError && (
              <p id="manager-reports-date-error" role="alert" className="text-badge font-semibold text-danger-text">
                {dateValidationError}
              </p>
            )}
          </div>
        ) : (
          <div className="text-caption text-text-secondary flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
            <span>
              {tManagerUi('analyzing_scope', {
                scope:
                  dateRange === 'This Week'
                    ? tManagerUi('range_this_week')
                    : dateRange === 'Last 30 Days'
                      ? tManagerUi('range_last_30_days')
                      : tManagerUi('range_this_month'),
              })}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
