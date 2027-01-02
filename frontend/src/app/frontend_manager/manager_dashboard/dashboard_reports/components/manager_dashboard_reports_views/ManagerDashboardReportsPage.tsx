'use client';
// RESPONSIBILITY: Orchestrate manager dashboard reports view, URL-synced date range filters, CSV export, and print controls.

import { ManagerDashboardReportsRequestError } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/api/manager_dashboard_reports.api';
import { ManagerDashboardReportsChartsGrid } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_charts/ManagerDashboardReportsChartsGrid';
import { ManagerDashboardReportsHeader } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_sections/ManagerDashboardReportsHeader';
import { ManagerDashboardReportsKpiGrid } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_sections/ManagerDashboardReportsKpiGrid';
import { ManagerDashboardReportsLoadingState } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_states/ManagerDashboardReportsLoadingState';
import { ManagerDashboardReportsTablesGrid } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_table_parts/ManagerDashboardReportsTablesGrid';
import { MANAGER_DASHBOARD_REPORTS_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/config/manager_dashboard_reports.url_config';
import { MANAGER_REPORTS_DATE_RANGES } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/constants/ManagerDashboardReportsConstants';
import { ManagerDashboardReportsContractBlockedError, useManagerReports } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/hooks/useManagerDashboardReports';
import type { ManagerDashboardReportsDateRange } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { exportManagerDashboardReportsCsv } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsCsvExport';
import { getCurrentUser } from '@/lib/auth';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';
import { Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

function parseDateRange(raw: string | null): ManagerDashboardReportsDateRange {
  if (raw && (MANAGER_REPORTS_DATE_RANGES as readonly string[]).includes(raw)) {
    return raw as ManagerDashboardReportsDateRange;
  }
  return 'This Month';
}

export default function ManagerDashboardReportsPage() {
  const tManagerUi = useTranslations('manager.manager_reports.ui');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sessionScope, setSessionScope] = useState<{ tenantId: string; branchId: string | null; userId: string; libraryName?: string; branchName?: string; enabled: boolean }>({
    tenantId: 'active-tenant',
    branchId: null,
    userId: 'active-manager',
    enabled: false,
  });

  // Dependency rationale: read manager auth metadata once after client mount so queries never collide on placeholder cache keys.
  useEffect(() => {
    try {
      const parsed = getCurrentUser('manager');
      if (!parsed) {
        setSessionScope((prev) => ({ ...prev, enabled: true }));
        return;
      }
      const tenantId = typeof parsed.libraryId === 'string' && parsed.libraryId.trim()
        ? parsed.libraryId.trim()
        : typeof parsed.tenantId === 'string' && parsed.tenantId.trim()
          ? parsed.tenantId.trim()
          : 'active-tenant';
      const branchId = typeof parsed.branchId === 'string' && parsed.branchId.trim() ? parsed.branchId.trim() : null;
      const userId = typeof parsed.id === 'string' && parsed.id.trim()
        ? parsed.id.trim()
        : typeof parsed.userId === 'string' && parsed.userId.trim()
          ? parsed.userId.trim()
          : 'active-manager';
      const libraryName = typeof parsed.libraryName === 'string' && parsed.libraryName.trim() ? parsed.libraryName.trim() : undefined;
      const branchName = typeof parsed.branchName === 'string' && parsed.branchName.trim() ? parsed.branchName.trim() : undefined;
      setSessionScope({ tenantId, branchId, userId, libraryName, branchName, enabled: true });
    } catch {
      setSessionScope((prev) => ({ ...prev, enabled: true }));
    }
  }, []);

  const dateRange = parseDateRange(searchParams?.get('range') ?? null);
  const isCustomMode = searchParams?.get('mode') === 'custom';
  const customStartDate = searchParams?.get('startDate') || '';
  const customEndDate = searchParams?.get('endDate') || '';
  const branchParam = searchParams?.get('branchId') || searchParams?.get('branch') || undefined;

  const todayIso = useMemo(
    () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()),
    [],
  );

  const customDateError = useMemo(() => {
    if (!isCustomMode) return null;
    if (!customStartDate || !customEndDate) return tManagerUi('date_error_incomplete');
    if (customStartDate > customEndDate) return tManagerUi('date_error_inverted');
    if (customEndDate > todayIso) return tManagerUi('date_error_future');
    return null;
  }, [customEndDate, customStartDate, isCustomMode, tManagerUi, todayIso]);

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

  const query = useManagerReports(queryParams, {
    ...sessionScope,
    enabled: sessionScope.enabled && !customDateError,
  });
  const activeDateScope = isCustomMode
    ? tManagerUi('custom_range')
    : dateRange === 'This Week'
      ? tManagerUi('range_this_week')
      : dateRange === 'Last 30 Days'
        ? tManagerUi('range_last_30_days')
        : tManagerUi('range_this_month');
  const fileScopeSlug = isCustomMode ? 'custom_range' : dateRange;
  const workspaceTitle = [sessionScope.libraryName, sessionScope.branchName].filter(Boolean).join(' — ');

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

  const handleExportCsv = () => {
    if (query.data) exportManagerDashboardReportsCsv(query.data, activeDateScope, locale, fileScopeSlug, workspaceTitle);
  };

  const headerNode = (
    <ManagerDashboardReportsHeader
      dateRange={dateRange}
      isCustomMode={isCustomMode}
      customStartDate={customStartDate}
      customEndDate={customEndDate}
      dateValidationError={customDateError}
      todayIso={todayIso}
      canExport={Boolean(query.data) && !query.isError && !customDateError}
      isFetching={query.isFetching}
      onRefresh={() => void query.refetch()}
      onExportCsv={handleExportCsv}
      onPrint={handlePrint}
      onUpdateParams={updateUrlParams}
    />
  );

  if (customDateError) {
    return (
      <div className="mgr-page mgr-reports-theme space-y-6">
        {headerNode}
        <div className="mgr-page-state p-8 text-center" role="alert" data-testid="manager-reports-date-invalid">
          <p className="mgr-page-subtitle text-danger-text font-semibold text-section-title">{customDateError}</p>
        </div>
      </div>
    );
  }

  if (query.isPending) {
    return <ManagerDashboardReportsLoadingState />;
  }

  if (query.isError) {
    const contractBlocked = query.error instanceof ManagerDashboardReportsContractBlockedError;
    const fallbackErr = tManagerUi('unable_to_load_reports');
    const safeErr =
      !contractBlocked &&
      query.error instanceof ManagerDashboardReportsRequestError &&
      query.error.statusCode >= 400 &&
      query.error.statusCode !== 401 &&
      query.error.statusCode < 500
        ? resolveSafeApiErrorMessage(query.error.safeMessage, query.error.statusCode, fallbackErr)
        : fallbackErr;
    return (
      <div className="mgr-page mgr-reports-theme space-y-6">
        {headerNode}
        <div
          className="mgr-page-state p-8 text-center"
          role={contractBlocked ? 'status' : 'alert'}
          data-testid="manager-reports-contract-state"
        >
          <p className="mgr-page-subtitle text-danger-text font-semibold text-section-title">
            {contractBlocked ? tManagerUi('reports_api_contract_not_supplied') : safeErr}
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
      data.maintenanceRows.length +
      (data.shiftProfitabilityRows?.length ?? 0) >
    0;

  return (
    <div className="mgr-page mgr-reports-theme space-y-6">
      {headerNode}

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
