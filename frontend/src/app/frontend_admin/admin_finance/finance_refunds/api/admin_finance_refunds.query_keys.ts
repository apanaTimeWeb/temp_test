/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminFinanceRefundsQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

function normalizeScope(scope?: AdminFinanceRefundsQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
  } as const;
}

/** Query keys owned by the admin_finance_refunds submodule. */
export const ADMIN_FINANCE_REFUNDS_QUERY_KEYS = {
  all: ['admin_finance_refunds'] as const,
  lists: (scope?: AdminFinanceRefundsQueryScope) =>
    [...ADMIN_FINANCE_REFUNDS_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminFinanceRefundsQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_FINANCE_REFUNDS_QUERY_KEYS.lists(scope), filters ?? {}] as const,
  details: (scope?: AdminFinanceRefundsQueryScope) =>
    [...ADMIN_FINANCE_REFUNDS_QUERY_KEYS.all, 'detail', normalizeScope(scope)] as const,
  detail: (resourceId: string, scope?: AdminFinanceRefundsQueryScope) =>
    [...ADMIN_FINANCE_REFUNDS_QUERY_KEYS.details(scope), resourceId] as const,
} as const;
