/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminDashboardReportsQueryTenantScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
}

function normalizeScope(scope?: AdminDashboardReportsQueryTenantScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
  } as const;
}

export const ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS = {
  all: ['admin_dashboard_reports'] as const,
  lists: (scope?: AdminDashboardReportsQueryTenantScope) =>
    [...ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminDashboardReportsQueryTenantScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.lists(scope), filters ?? {}] as const,
  details: (scope?: AdminDashboardReportsQueryTenantScope) =>
    [...ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.all, 'detail', normalizeScope(scope)] as const,
  detail: (resourceId: string, scope?: AdminDashboardReportsQueryTenantScope) =>
    [...ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.details(scope), resourceId] as const,
} as const;
