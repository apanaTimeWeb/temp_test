'use client';
// RESPONSIBILITY: Owns dashboard overview server state via TanStack Query v5 with strict tenant-scoped keys.

import {
  fetchManagerDashboardData,
  ManagerDashboardOverviewContractBlockedError,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import { MANAGER_DASHBOARD_QUERY_KEYS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.query_keys';
import type {
  ManagerDashboardOverviewQueryParams,
  ManagerDashboardOverviewTenantScope,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

export { ManagerDashboardOverviewContractBlockedError };

const DASHBOARD_STALE_TIME_MS = 30_000;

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
    staleTime: DASHBOARD_STALE_TIME_MS,
    enabled: scope?.enabled ?? true,
    placeholderData: (prev, prevQuery) => {
      const pk = prevQuery?.queryKey;
      return pk && pk[1] === tenantScope.tenantId && pk[2] === (tenantScope.branchId ?? 'all') && pk[3] === (tenantScope.userId ?? 'anon') ? prev : undefined;
    },
  });
}
