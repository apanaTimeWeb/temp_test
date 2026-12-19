export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export interface AdminAccountsExpensesListFilters {
  status?: string;
  category?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export function buildExpensesScopeKey(scope: QueryTenantScope): string {
  return `${scope.libraryId ?? ''}|${scope.branchId ?? ''}|${scope.userId ?? ''}|${scope.role ?? ''}`;
}

export const adminAccountsExpensesQueryKeys = {
  all: (scope: QueryTenantScope) =>
    [
      'admin',
      'accounting',
      'expenses',
      {
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
        ...(scope.role ? { role: scope.role } : {}),
      },
    ] as const,
  list: (scope: QueryTenantScope, filters?: AdminAccountsExpensesListFilters) =>
    [
      ...adminAccountsExpensesQueryKeys.all(scope),
      'list',
      {
        status: filters?.status ?? 'all',
        category: filters?.category ?? 'all',
        search: filters?.search ?? '',
        startDate: filters?.startDate ?? '',
        endDate: filters?.endDate ?? '',
      },
    ] as const,
  categories: (scope: QueryTenantScope) =>
    [...adminAccountsExpensesQueryKeys.all(scope), 'categories'] as const,
};
