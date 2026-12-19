/** Dedicated query-key registry for admin_finance/finance_referrals. */

export interface AdminFinanceReferralsQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

function normalizeScope(scope?: AdminFinanceReferralsQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
  } as const;
}

export const ADMIN_FINANCE_REFERRALS_QUERY_KEYS = {
  all: ['admin_finance_referrals'] as const,
  lists: (scope?: AdminFinanceReferralsQueryScope) =>
    [...ADMIN_FINANCE_REFERRALS_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminFinanceReferralsQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_FINANCE_REFERRALS_QUERY_KEYS.lists(scope), filters ?? {}] as const,
} as const;
