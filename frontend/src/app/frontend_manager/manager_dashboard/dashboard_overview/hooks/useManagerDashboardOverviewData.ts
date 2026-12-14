'use client';
// DATA FLOW: API (manager_dashboard_overview.api) -> TanStack Query v5 -> useManagerDashboardData -> ManagerDashboardOverviewClient

import {
  fetchManagerDashboardData,
  ManagerDashboardOverviewContractBlockedError,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import { MANAGER_DASHBOARD_QUERY_KEYS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.query_keys';
import type {
  ManagerDashboardOverviewQueryParams,
  ManagerDashboardOverviewTenantScope,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export { ManagerDashboardOverviewContractBlockedError };

const DASHBOARD_STALE_TIME_MS = 30_000;

/**
 * @description Owns dashboard overview server state via TanStack Query v5 with tenant-scoped keys and filter parameter propagation.
 * @dependencies Requires QueryClientProvider and @/lib/api.
 * @edge-case Preserves previous period data during timeRange transitions via placeholderData: keepPreviousData.
 */
export function useManagerDashboardData(
  params: ManagerDashboardOverviewQueryParams = {},
  scope?: Partial<ManagerDashboardOverviewTenantScope>,
) {
  const tenantScope: ManagerDashboardOverviewTenantScope = useMemo(
    () => ({
      tenantId: scope?.tenantId ?? 'active-tenant',
      branchId: scope?.branchId ?? params.branchId ?? null,
      userId: scope?.userId ?? 'active-manager',
    }),
    [params.branchId, scope?.branchId, scope?.tenantId, scope?.userId],
  );

  return useQuery({
    queryKey: MANAGER_DASHBOARD_QUERY_KEYS.overview(tenantScope, params),
    queryFn: () => fetchManagerDashboardData(params),
    placeholderData: keepPreviousData,
    staleTime: DASHBOARD_STALE_TIME_MS,
  });
}
