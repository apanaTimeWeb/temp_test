/** Dedicated query-key registry for admin_finance/finance_security_deposits. */

export interface AdminFinanceSecurityDepositsQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

function normalizeScope(scope?: AdminFinanceSecurityDepositsQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
  } as const;
}

export const ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS = {
  all: ['admin_finance_security_deposits'] as const,
  lists: (scope?: AdminFinanceSecurityDepositsQueryScope) =>
    [...ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminFinanceSecurityDepositsQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS.lists(scope), filters ?? {}] as const,
} as const;
