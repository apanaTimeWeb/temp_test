export interface ManagerFinancePaymentPromisesKeyFilters {
  status?: string;
  search?: string;
}

export interface ManagerFinancePaymentPromisesTenantScope {
  libraryId?: string;
  branchId?: string | null;
  userId?: string;
}

export const MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS = {
  all: ['manager', 'finance', 'payment_promises'] as const,
  list: (
    scopeOrLibraryId: string | ManagerFinancePaymentPromisesTenantScope | undefined,
    filters?: ManagerFinancePaymentPromisesKeyFilters,
  ) => {
    const scope: ManagerFinancePaymentPromisesTenantScope =
      typeof scopeOrLibraryId === 'string' || scopeOrLibraryId === undefined
        ? { libraryId: scopeOrLibraryId }
        : scopeOrLibraryId;
    return [
      'manager',
      'finance',
      'payment_promises',
      'list',
      scope.libraryId ?? 'active',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
      filters ?? {},
    ] as const;
  },
} as const;
