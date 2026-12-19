// RESPONSIBILITY: Dedicated tenant/user-scoped TanStack Query key registry for admin_finance_payments.

export interface AdminFinancePaymentsQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
  readonly role?: string | null;
}

function normalizeScope(scope?: AdminFinancePaymentsQueryScope) {
  const base: {
    libraryId: string | null;
    branchId: string | null;
    userId: string | null;
    role?: string | null;
  } = {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
  };
  if (scope?.role !== undefined) base.role = scope.role;
  return base;
}

export function buildFinancePaymentsScopeKey(scope?: AdminFinancePaymentsQueryScope): string {
  const normalized = normalizeScope(scope);
  return `${normalized.libraryId ?? 'none'}|${normalized.branchId ?? 'all'}|${normalized.userId ?? 'anon'}|${normalized.role ?? 'none'}`;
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
