'use client';
// RESPONSIBILITY: Orchestrate manager dashboard reports view, URL-synced date range filters, CSV export, and print controls.

import { ManagerDashboardReportsChartsGrid } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_charts/ManagerDashboardReportsChartsGrid';
import { ManagerDashboardReportsKpiGrid } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_sections/ManagerDashboardReportsKpiGrid';
import { ManagerDashboardReportsLoadingState } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_states/ManagerDashboardReportsLoadingState';
import { ManagerDashboardReportsTablesGrid } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_table_parts/ManagerDashboardReportsTablesGrid';
import { MANAGER_DASHBOARD_REPORTS_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/config/manager_dashboard_reports.url_config';
import { MANAGER_REPORTS_DATE_RANGES } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/constants/ManagerDashboardReportsConstants';
import { ManagerDashboardReportsContractBlockedError, useManagerReports } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/hooks/useManagerDashboardReports';
import type { ManagerDashboardReportsDateRange } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { exportManagerDashboardReportsCsv } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsCsvExport';
import { format } from 'date-fns';
import { CalendarRange, Clock, Download, Loader2, Printer, RotateCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

function parseDateRange(raw: string | null): ManagerDashboardReportsDateRange {
  if (raw && (MANAGER_REPORTS_DATE_RANGES as readonly string[]).includes(raw)) {
    return raw as ManagerDashboardReportsDateRange;
  }
  return 'This Month';
}

export default function ManagerDashboardReportsPage() {
  const tManagerUi = useTranslations('manager.manager_reports.ui');
  const router = useRouter();
  const searchParams = useSearchParams();

  const dateRange = parseDateRange(searchParams?.get('range') ?? null);
  const isCustomMode = searchParams?.get('mode') === 'custom';
  const customStartDate = searchParams?.get('startDate') || '';
  const customEndDate = searchParams?.get('endDate') || '';
  const branchParam = searchParams?.get('branch') || undefined;

  const updateUrlParams = useCallback(
    (updates: Record<string, string | undefined>) => {
      const next = new URLSearchParams(searchParams?.toString() ?? '');
      for (const [key, val] of Object.entries(updates)) {
        if (val) next.set(key, val);
        else next.delete(key);
      }
      const queryStr = next.toString();
      router.replace(queryStr ? `${MANAGER_DASHBOARD_REPORTS_ROUTES.root}?${queryStr}` : MANAGER_DASHBOARD_REPORTS_ROUTES.root);
    },
    [router, searchParams],
  );

  const queryParams = useMemo(
    () => ({
      dateRange,
      startDate: isCustomMode && customStartDate ? customStartDate : undefined,
      endDate: isCustomMode && customEndDate ? customEndDate : undefined,
      branchId: branchParam,
    }),
    [branchParam, customEndDate, customStartDate, dateRange, isCustomMode],
  );

  const query = useManagerReports(queryParams);
  const activeDateScope = isCustomMode ? tManagerUi('custom_range') : dateRange;

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleExportCsv = () => {
    if (!query.data) return;
    exportManagerDashboardReportsCsv(query.data, activeDateScope);
  };

  if (query.isPending) {
    return <ManagerDashboardReportsLoadingState />;
  }

  if (query.isError) {
    const contractBlocked = query.error instanceof ManagerDashboardReportsContractBlockedError;
    return (
      <div
        className="mgr-page-state mgr-reports-theme p-8 text-center"
        role={contractBlocked ? 'status' : 'alert'}
        data-testid="manager-reports-contract-state"
      >
        <p className="mgr-page-subtitle text-danger-text font-semibold text-section-title">
          {contractBlocked ? tManagerUi('reports_api_contract_not_supplied') : tManagerUi('unable_to_load_reports')}
        </p>
        {!contractBlocked && (
          <button
            type="button"
            className="mt-4 min-w-28 min-h-11 px-4 py-2 rounded-md bg-primary text-on-primary font-bold text-caption hover:bg-primary-hover shadow-card motion-safe:transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
          >
            {query.isFetching && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />}
            <span>{tManagerUi('retry')}</span>
          </button>
        )}
      </div>
    );
  }

  const data = query.data;
  if (!data) {
    return (
      <div className="mgr-page-state mgr-reports-theme p-8 text-center text-text-secondary" role="status">
        {tManagerUi('no_report_data_available')}
      </div>
    );
  }

  const hasReportData =
    data.kpiCards.length +
    data.occupancyData.length +
    data.growthData.length +
    data.attendanceData.length +
    data.absenteesChartData.length +
    data.complaintsData.length +
    data.absenteeRows.length +
    data.conversionRows.length +
    data.seatRows.length +
    data.lockerRows.length +
    data.maintenanceRows.length >
    0;

  return (
    <div className="mgr-page mgr-reports-theme space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-card motion-safe:transition-all motion-safe:duration-base">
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
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
              className="inline-flex items-center justify-center gap-1.5 min-w-28 min-h-11 px-3 py-2 rounded-md border border-border bg-card text-caption font-semibold text-text-primary hover:bg-surface-hover hover:border-primary motion-safe:transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {query.isFetching ? (
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <RotateCw size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
              )}
              <span>{query.isFetching ? tManagerUi('refreshing') : tManagerUi('refresh')}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-3.5 py-2 rounded-md bg-card border border-border hover:border-primary text-text-primary text-caption font-bold hover:bg-surface-hover shadow-card motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <Download size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
              <span>{tManagerUi('export_csv')}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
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
            <div className="inline-flex flex-wrap items-center rounded-md bg-surface-highlight border border-border p-1 gap-1">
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
                    onClick={() =>
                      updateUrlParams({
                        range,
                        mode: undefined,
                        startDate: undefined,
                        endDate: undefined,
                      })
                    }
                    className={`min-h-10 px-3 py-1.5 rounded-sm text-caption font-semibold motion-safe:transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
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
                onClick={() => {
                  const todayIso = format(new Date(), 'yyyy-MM-dd');
                  updateUrlParams({
                    mode: 'custom',
                    startDate: customStartDate || todayIso,
                    endDate: customEndDate || todayIso,
                  });
                }}
                className={`min-h-10 px-3 py-1.5 rounded-sm text-caption font-semibold motion-safe:transition-all cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                  isCustomMode
                    ? 'bg-primary text-on-primary shadow-card font-bold'
                    : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                <CalendarRange size={18} strokeWidth={2} aria-hidden="true" />
                <span>{tManagerUi('custom_range')}</span>
              </button>
            </div>

            <select
              id="manager-reports-date-range"
              aria-label={tManagerUi('date_range')}
              className="sr-only"
              value={dateRange}
              onChange={(event) =>
                updateUrlParams({
                  range: event.target.value,
                  mode: undefined,
                  startDate: undefined,
                  endDate: undefined,
                })
              }
            >
              {MANAGER_REPORTS_DATE_RANGES.map((range) => (
                <option key={range} value={range}>
                  {range}
                </option>
              ))}
            </select>
          </div>

          {isCustomMode ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-card border border-border p-1.5 rounded-md text-caption shadow-card">
              <span className="text-text-secondary font-medium ps-1">{tManagerUi('date_from')}</span>
              <input
                type="date"
                aria-label={tManagerUi('date_from')}
                value={customStartDate}
                onChange={(e) => updateUrlParams({ startDate: e.target.value || undefined })}
                className="rounded-sm bg-input border border-border-input px-2 py-1 text-caption text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <span className="text-text-secondary font-medium">{tManagerUi('date_to')}</span>
              <input
                type="date"
                aria-label={tManagerUi('date_to')}
                value={customEndDate}
                onChange={(e) => updateUrlParams({ endDate: e.target.value || undefined })}
                className="rounded-sm bg-input border border-border-input px-2 py-1 text-caption text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          ) : (
            <div className="text-caption text-text-secondary flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
              <span>{tManagerUi('analyzing_scope', { scope: dateRange })}</span>
            </div>
          )}
        </div>
      </div>

      {!hasReportData ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center" role="status">
          <p className="text-body text-text-secondary">{tManagerUi('no_report_data_available')}</p>
        </div>
      ) : (
        <div className="space-y-6">
          <ManagerDashboardReportsKpiGrid cards={data.kpiCards} dateRange={activeDateScope} />
          <ManagerDashboardReportsChartsGrid data={data} dateRange={activeDateScope} />
          <ManagerDashboardReportsTablesGrid data={data} dateRange={activeDateScope} />
        </div>
      )}
    </div>
  );
}
