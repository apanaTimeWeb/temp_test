import type {
  ManagerDashboardReportsDateRange,
  ManagerDashboardReportsQueryParams,
  ManagerDashboardReportsTenantScope,
} from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';

/** Tenant-scoped TanStack Query keys for manager dashboard reports. */
export const MANAGER_DASHBOARD_REPORTS_QUERY_KEYS = {
  all: (scope: ManagerDashboardReportsTenantScope) =>
    ['manager_dashboard_reports', scope.tenantId, scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  report: (
    scope: ManagerDashboardReportsTenantScope,
    params: ManagerDashboardReportsQueryParams,
  ) => [...MANAGER_DASHBOARD_REPORTS_QUERY_KEYS.all(scope), 'report', params] as const,
};

/** Legacy helper preserved for backward-compatible unit assertions. */
export const getManagerReportsQueryKey = (
  dateRange: ManagerDashboardReportsDateRange,
  scope: ManagerDashboardReportsTenantScope = { tenantId: 'active-tenant', branchId: null, userId: 'active-manager' },
) => MANAGER_DASHBOARD_REPORTS_QUERY_KEYS.report(scope, { dateRange });
