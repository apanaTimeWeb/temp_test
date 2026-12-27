export interface ManagerFinanceFinesPaymentsKeyFilters {
  status?: string;
  search?: string;
}

export interface ManagerFinanceFinesPaymentsTenantScope {
  libraryId?: string;
  branchId?: string | null;
  userId?: string;
}

export const MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS = {
  all: ['manager', 'finance', 'fines_payments'] as const,
  list: (
    scopeOrLibraryId: string | ManagerFinanceFinesPaymentsTenantScope | undefined,
    filters?: ManagerFinanceFinesPaymentsKeyFilters,
  ) => {
    const scope: ManagerFinanceFinesPaymentsTenantScope =
      typeof scopeOrLibraryId === 'string' || scopeOrLibraryId === undefined
        ? { libraryId: scopeOrLibraryId }
        : scopeOrLibraryId;
    return [
      'manager',
      'finance',
      'fines_payments',
      'list',
      scope.libraryId ?? 'active',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
      filters ?? {},
    ] as const;
  },
} as const;
