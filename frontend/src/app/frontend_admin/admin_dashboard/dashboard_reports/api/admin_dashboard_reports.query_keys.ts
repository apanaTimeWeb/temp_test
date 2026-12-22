// RESPONSIBILITY: Dedicated tenant-, branch-, role-, and user-scoped query-key registry for dashboard_reports.
export interface AdminDashboardReportsQueryTenantScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string;
  readonly role?: string;
}

function normalizeScope(scope?: AdminDashboardReportsQueryTenantScope) {
  const base = {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
  };
  if (scope?.userId !== undefined || scope?.role !== undefined) {
    return {
      ...base,
      userId: scope?.userId ?? 'anon',
      role: scope?.role ?? 'admin',
    } as const;
  }
  return base;
}

export function buildReportsScopeKey(scope?: AdminDashboardReportsQueryTenantScope): string {
  return `${scope?.role ?? 'admin'}|${scope?.userId ?? 'anon'}|${scope?.libraryId ?? 'all'}|${scope?.branchId ?? 'all'}`;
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
