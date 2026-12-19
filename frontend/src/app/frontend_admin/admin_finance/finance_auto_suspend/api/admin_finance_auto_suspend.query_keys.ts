/** Dedicated query-key registry for admin_finance/finance_auto_suspend. */

export interface AdminFinanceAutoSuspendQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

function normalizeScope(scope?: AdminFinanceAutoSuspendQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
  } as const;
}

export const ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS = {
  all: ['admin_finance_auto_suspend'] as const,
  rules: (scope?: AdminFinanceAutoSuspendQueryScope) =>
    [...ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all, 'rules', normalizeScope(scope)] as const,
  suspendedMembers: (scope?: AdminFinanceAutoSuspendQueryScope) =>
    [...ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all, 'suspended_members', normalizeScope(scope)] as const,
} as const;
