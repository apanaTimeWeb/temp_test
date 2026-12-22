// RESPONSIBILITY: Define the typed, session/tenant-scoped query-key registry for billing_invoices.
// FLOW: Feature query hooks -> superadmin_billing_invoices.query_keys.ts -> TanStack Query v5 cache keys.

export interface BillingInvoicesQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

export const SUPERADMIN_BILLING_INVOICES_QUERY_KEYS = {
  all: ['superadmin', 'superadmin_billing', 'billing_invoices'] as const,
  scopedAll: (scope: BillingInvoicesQueryScope) =>
    [
      'superadmin',
      'superadmin_billing',
      'billing_invoices',
      scope.tenantId ?? 'platform',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  lists: () => [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.all, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.lists(), filters] as const,
  scopedList: (
    scope: BillingInvoicesQueryScope,
    filters: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedAll(scope), 'list', filters] as const,
  details: () => [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.details(), id] as const,
  scopedDetail: (scope: BillingInvoicesQueryScope, id: string) =>
    [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
  libraries: () => [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.all, 'libraries'] as const,
  scopedLibraries: (scope: BillingInvoicesQueryScope) =>
    [...SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedAll(scope), 'libraries'] as const,
} as const;
