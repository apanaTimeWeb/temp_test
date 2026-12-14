// RESPONSIBILITY: Canonical TanStack Query key factory for superadmin_billing/billing_revenue_reports.
export const SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS = {
  all: ['superadmin', 'billing_revenue_reports'] as const,
  list: () => [...SUPERADMIN_BILLING_REVENUE_REPORTS_QUERY_KEYS.all, 'list'] as const,
} as const;
