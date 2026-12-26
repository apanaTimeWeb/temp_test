'use client';
// RESPONSIBILITY: Owns the analytics page header, date-range tabs, accessible branch filter, and CSV/print controls.
import {
  ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_LABEL_KEYS,
  ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS,
} from '@/app/frontend_admin/admin_dashboard/dashboard_reports/constants/admin_dashboard_reports.constants';
import type { AdminDashboardReportsAnalyticsPageHeaderSectionProps } from '@/app/frontend_admin/admin_dashboard/dashboard_reports/types/AdminDashboardReportsComponentTypes';
import { Calendar, Download, Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

/** Renders executive reports header, keyboard-navigable date-range tabs, and export/print actions. */
export default function AdminDashboardReportsAnalyticsPageHeaderSection(props: AdminDashboardReportsAnalyticsPageHeaderSectionProps) {
  const t = useTranslations('ADMIN_REPORTS');

  const handleRangeTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const currentIndex = ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS.findIndex((option) => option.key === props.range);
    let nextIndex: number | undefined;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS.length) % ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS.length - 1;
    if (nextIndex === undefined) return;
    event.preventDefault();
    const nextOption = ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS[nextIndex];
    if (!nextOption) return;
    props.onRangeChange(nextOption.key);
    event.currentTarget.querySelector<HTMLButtonElement>(`#admin-reports-range-tab-${nextOption.key}`)?.focus();
  };

  return (
    <section aria-label={t('PAGE_TITLE')} className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary break-words">
              {t('PAGE_TITLE')}
            </h1>
            <p className="text-xs sm:text-sm text-text-secondary break-words">
              {t('PAGE_SUBTITLE')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              data-testid="admin_dashboard_reports-AdminDashboardReportsAnalytics-control-007"
              title={t('CSV_DEMO_TITLE')}
              disabled={Boolean(props.isExportDisabled)}
              onClick={props.onExportCsv}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-input border border-border hover:border-border-focus text-text-primary text-xs font-bold hover:bg-surface-hover shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex-1 sm:flex-initial"
            >
              <Download size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
              <span>{t('CSV_EXPORT')}</span>
            </button>

            <button
              type="button"
              data-testid="admin_dashboard_reports-AdminDashboardReportsAnalytics-control-004"
              onClick={props.onPrint}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer flex-1 sm:flex-initial"
              title={t('PRINT_SAVE_PDF')}
            >
              <Printer size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{t('PRINT_SAVE_PDF')}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
              <Calendar size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
              {t('REPORT_RANGE_LABEL')}:
            </span>
            <div
              data-testid="admin_dashboard_reports-AdminDashboardReportsAnalytics-control-001"
              className="inline-flex flex-wrap items-center rounded-xl bg-input border border-border p-1 gap-1"
              role="tablist"
              aria-label={t('REPORT_RANGE_LABEL')}
              aria-orientation="horizontal"
              onKeyDown={handleRangeTabKeyDown}
            >
              {ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_OPTIONS.map((option) => (
                <button
                  type="button"
                  role="tab"
                  id={`admin-reports-range-tab-${option.key}`}
                  aria-controls="admin-reports-range-panel"
                  data-testid={`admin_dashboard_reports-AdminDashboardReportsAnalytics-range-${option.key}`}
                  key={option.key}
                  aria-selected={props.range === option.key}
                  tabIndex={props.range === option.key ? 0 : -1}
                  onClick={() => props.onRangeChange(option.key)}
                  className={`min-h-11 px-3 py-1.5 rounded-lg text-xs font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                    props.range === option.key
                      ? 'bg-primary text-on-primary shadow-card font-bold'
                      : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                  }`}
                >
                  {t(ADMIN_DASHBOARD_REPORTS_ANALYTICS_RANGE_LABEL_KEYS[option.key])}
                </button>
              ))}
            </div>
          </div>

          {/* Hidden from Tab order; retained for programmatic/combobox accessibility contract while global branch switcher is authoritative. */}
          <label htmlFor="admin-reports-branch-filter" className="sr-only">
            <span>{t('BRANCH_FILTER')}</span>
            <select
              id="admin-reports-branch-filter"
              name="branchFilter"
              tabIndex={-1}
              data-testid="admin_dashboard_reports-AdminDashboardReportsAnalytics-control-003"
              aria-label={t('BRANCH_FILTER')}
              value={props.branch}
              onChange={(event) => props.onBranchChange(event.target.value)}
              className="sr-only"
            >
              <option value="All Branches">{t('ALL_BRANCHES')}</option>
              {Array.from(new Set(props.branchOptions)).map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </section>
  );
}

export type { AdminDashboardReportsAnalyticsPageHeaderSectionProps };
