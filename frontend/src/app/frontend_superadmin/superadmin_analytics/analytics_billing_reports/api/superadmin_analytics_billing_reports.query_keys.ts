// api/superadmin_analytics_billing_reports.query_keys.ts
// TanStack Query Key factory for Billing Reports (session-scoped under Rule 18)

export const SUPERADMIN_BILLING_REPORTS_QUERY_KEYS = {
  all: ['superadmin_billing_reports'] as const,
  scopedAll: (scope: string) => [...SUPERADMIN_BILLING_REPORTS_QUERY_KEYS.all, scope] as const,
  overview: (filters: Record<string, unknown>) =>
    [...SUPERADMIN_BILLING_REPORTS_QUERY_KEYS.all, 'overview', filters] as const,
  scopedOverview: (scope: string, filters: Record<string, unknown>) =>
    [...SUPERADMIN_BILLING_REPORTS_QUERY_KEYS.scopedAll(scope), 'overview', filters] as const,
};
