/** Dedicated query-key registry for admin_finance/finance_auto_suspend. */

export interface AdminFinanceAutoSuspendQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
  readonly role?: string | null;
}

function normalizeScope(scope?: AdminFinanceAutoSuspendQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
    ...(scope?.role ? { role: scope.role } : {}),
  } as const;
}

export function buildAutoSuspendScopeKey(scope?: AdminFinanceAutoSuspendQueryScope): string {
  const n = normalizeScope(scope);
  return `${n.libraryId ?? ''}|${n.branchId ?? ''}|${n.userId ?? ''}|${n.role ?? ''}`;
}

export const ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS = {
  all: ['admin_finance_auto_suspend'] as const,
  rules: (scope?: AdminFinanceAutoSuspendQueryScope) =>
    [...ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all, 'rules', normalizeScope(scope)] as const,
  suspendedMembers: (scope?: AdminFinanceAutoSuspendQueryScope) =>
    [...ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all, 'suspended_members', normalizeScope(scope)] as const,
} as const;
