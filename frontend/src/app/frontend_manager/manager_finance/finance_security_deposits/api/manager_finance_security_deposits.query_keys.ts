export interface ManagerFinanceSecurityDepositsKeyFilters {
  status?: string;
  search?: string;
}

export interface ManagerFinanceSecurityDepositsTenantScope {
  libraryId?: string;
  branchId?: string | null;
  userId?: string;
}

export const MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS = {
  all: ['manager', 'finance', 'security_deposits'] as const,
  list: (
    scopeOrLibraryId: string | ManagerFinanceSecurityDepositsTenantScope | undefined,
    filters?: ManagerFinanceSecurityDepositsKeyFilters,
  ) => {
    const scope: ManagerFinanceSecurityDepositsTenantScope =
      typeof scopeOrLibraryId === 'string' || scopeOrLibraryId === undefined
        ? { libraryId: scopeOrLibraryId }
        : scopeOrLibraryId;
    return [
      'manager',
      'finance',
      'security_deposits',
      'list',
      scope.libraryId ?? 'active',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
      filters ?? {},
    ] as const;
  },
} as const;
