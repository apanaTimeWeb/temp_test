'use client';
// DATA FLOW: API (manager_dashboard_reports.api) -> TanStack Query v5 -> useManagerReports -> ManagerDashboardReportsPage

import {
  fetchManagerReports,
  ManagerDashboardReportsContractBlockedError,
} from '@/app/frontend_manager/manager_dashboard/dashboard_reports/api/manager_dashboard_reports.api';
import { MANAGER_DASHBOARD_REPORTS_QUERY_KEYS } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/api/manager_dashboard_reports.query_keys';
import type {
  ManagerDashboardReportsDateRange,
  ManagerDashboardReportsQueryParams,
  ManagerDashboardReportsTenantScope,
} from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export { ManagerDashboardReportsContractBlockedError };

const REPORTS_STALE_TIME_MS = 30_000;
const MAX_RETRY_COUNT = 3;

/**
 * @description Owns manager reports server state via TanStack Query v5 with tenant-scoped cache keys and date range propagation.
 * @dependencies Requires QueryClientProvider and @/lib/api.
 * @edge-case Skips retries when ManagerDashboardReportsContractBlockedError is thrown; keeps previous data during range switch.
 */
export function useManagerReports(
  dateRangeOrParams: ManagerDashboardReportsDateRange | ManagerDashboardReportsQueryParams,
  scope?: Partial<ManagerDashboardReportsTenantScope>,
) {
  const params: ManagerDashboardReportsQueryParams = useMemo(
    () => (typeof dateRangeOrParams === 'string' ? { dateRange: dateRangeOrParams } : dateRangeOrParams),
    [dateRangeOrParams],
  );

  const tenantScope: ManagerDashboardReportsTenantScope = useMemo(
    () => ({
      tenantId: scope?.tenantId ?? 'active-tenant',
      branchId: scope?.branchId ?? params.branchId ?? null,
      userId: scope?.userId ?? 'active-manager',
    }),
    [params.branchId, scope?.branchId, scope?.tenantId, scope?.userId],
  );

  return useQuery({
    queryKey: MANAGER_DASHBOARD_REPORTS_QUERY_KEYS.report(tenantScope, params),
    queryFn: () => fetchManagerReports(params),
    placeholderData: keepPreviousData,
    staleTime: REPORTS_STALE_TIME_MS,
    retry: (failureCount, error) =>
      !(error instanceof ManagerDashboardReportsContractBlockedError) && failureCount < MAX_RETRY_COUNT,
  });
}
