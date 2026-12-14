import type {
  ManagerDashboardOverviewQueryParams,
  ManagerDashboardOverviewTenantScope,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';

/** Tenant-scoped TanStack Query keys for manager dashboard overview. */
export const MANAGER_DASHBOARD_QUERY_KEYS = {
  all: (scope: ManagerDashboardOverviewTenantScope) =>
    ['manager_dashboard_overview', scope.tenantId, scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  overview: (
    scope: ManagerDashboardOverviewTenantScope = { tenantId: 'active-tenant', branchId: null, userId: 'active-manager' },
    params: ManagerDashboardOverviewQueryParams = {},
  ) => [...MANAGER_DASHBOARD_QUERY_KEYS.all(scope), 'overview', params] as const,
};
