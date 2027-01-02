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
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export { ManagerDashboardReportsContractBlockedError };

const REPORTS_STALE_TIME_MS = 30_000;
const MAX_RETRY_COUNT = 3;

/**
 * Owns manager reports server state via TanStack Query v5 with tenant-scoped cache keys.
 * Deliberately omits previous-data retention so branch/period switches never leak stale cross-scope data.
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
    staleTime: REPORTS_STALE_TIME_MS,
    enabled: scope?.enabled ?? true,
    placeholderData: (prev, prevQuery) => {
      const pk = prevQuery?.queryKey;
      return pk && pk[1] === tenantScope.tenantId && pk[2] === (tenantScope.branchId ?? 'all') && pk[3] === (tenantScope.userId ?? 'anon') ? prev : undefined;
    },
    retry: (failureCount, error) =>
      !(error instanceof ManagerDashboardReportsContractBlockedError) && failureCount < MAX_RETRY_COUNT,
  });
}
