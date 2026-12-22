// api/superadmin_analytics_platform_reports.query_keys.ts
// TanStack Query Key factory for Platform Reports (session-scoped under Rule 18)

export const SUPERADMIN_PLATFORM_REPORTS_QUERY_KEYS = {
  all: ['superadmin_platform_reports'] as const,
  scopedAll: (scope: string) => [...SUPERADMIN_PLATFORM_REPORTS_QUERY_KEYS.all, scope] as const,
  overview: (filters: Record<string, unknown>) =>
    [...SUPERADMIN_PLATFORM_REPORTS_QUERY_KEYS.all, 'overview', filters] as const,
  scopedOverview: (scope: string, filters: Record<string, unknown>) =>
    [...SUPERADMIN_PLATFORM_REPORTS_QUERY_KEYS.scopedAll(scope), 'overview', filters] as const,
};
