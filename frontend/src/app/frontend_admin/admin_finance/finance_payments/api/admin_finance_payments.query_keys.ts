/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminFinancePaymentsQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

function normalizeScope(scope?: AdminFinancePaymentsQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
  } as const;
}

/** Query keys owned by the admin_finance_payments submodule. */
export const ADMIN_FINANCE_PAYMENTS_QUERY_KEYS = {
  all: ['admin_finance_payments'] as const,
  lists: (scope?: AdminFinancePaymentsQueryScope) =>
    [...ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminFinancePaymentsQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.lists(scope), filters ?? {}] as const,
  details: (scope?: AdminFinancePaymentsQueryScope) =>
    [...ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.all, 'detail', normalizeScope(scope)] as const,
  detail: (resourceId: string, scope?: AdminFinancePaymentsQueryScope) =>
    [...ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.details(scope), resourceId] as const,
} as const;
