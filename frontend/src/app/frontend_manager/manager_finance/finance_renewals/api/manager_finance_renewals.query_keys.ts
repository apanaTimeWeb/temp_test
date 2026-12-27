export interface ManagerFinanceRenewalsListKeyFilters {
  filter?: string;
  search?: string;
}

export interface ManagerFinanceRenewalsTenantScope {
  libraryId?: string;
  branchId?: string | null;
  userId?: string;
}

export const MANAGER_FINANCE_RENEWALS_QUERY_KEYS = {
  all: ['manager', 'finance', 'renewals'] as const,
  list: (
    scopeOrLibraryId: string | ManagerFinanceRenewalsTenantScope | undefined,
    filters?: ManagerFinanceRenewalsListKeyFilters,
  ) => {
    const scope: ManagerFinanceRenewalsTenantScope =
      typeof scopeOrLibraryId === 'string' || scopeOrLibraryId === undefined
        ? { libraryId: scopeOrLibraryId }
        : scopeOrLibraryId;
    return [
      'manager',
      'finance',
      'renewals',
      'list',
      scope.libraryId ?? 'active',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
      filters ?? {},
    ] as const;
  },
} as const;
