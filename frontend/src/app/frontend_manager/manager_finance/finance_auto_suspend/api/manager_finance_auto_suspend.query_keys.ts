export interface ManagerFinanceAutoSuspendKeyFilters {
  status?: string;
  search?: string;
}

export interface ManagerFinanceAutoSuspendTenantScope {
  libraryId?: string;
  branchId?: string | null;
  userId?: string;
}

export const MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS = {
  all: ['manager', 'finance', 'auto_suspend'] as const,
  list: (
    scopeOrLibraryId: string | ManagerFinanceAutoSuspendTenantScope | undefined,
    filters?: ManagerFinanceAutoSuspendKeyFilters,
  ) => {
    const scope: ManagerFinanceAutoSuspendTenantScope =
      typeof scopeOrLibraryId === 'string' || scopeOrLibraryId === undefined
        ? { libraryId: scopeOrLibraryId }
        : scopeOrLibraryId;
    return [
      'manager',
      'finance',
      'auto_suspend',
      'list',
      scope.libraryId ?? 'active',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
      filters ?? {},
    ] as const;
  },
} as const;
