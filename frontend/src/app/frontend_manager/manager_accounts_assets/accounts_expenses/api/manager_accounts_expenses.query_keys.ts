// RESPONSIBILITY: Session-scoped TanStack Query v5 key factory for manager accounts_expenses.
export interface ManagerAccountsExpensesQueryTenantScope {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

export interface ManagerAccountsExpensesKeyFilters {
  category?: string;
  search?: string;
  mode?: string;
  horizon?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  page?: number;
  limit?: number;
}

const BASE_KEY = ['manager', 'accounts_assets', 'expenses'] as const;

export const MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS = {
  all: BASE_KEY,
  scopedAll: (scope: ManagerAccountsExpensesQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
    ] as const,
  scopedList: (
    scope: ManagerAccountsExpensesQueryTenantScope,
    filters?: ManagerAccountsExpensesKeyFilters,
  ) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
      'list',
      filters ?? {},
    ] as const,
  scopedBranchInfo: (scope: ManagerAccountsExpensesQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
      'branch_info',
    ] as const,
  list: (libraryId: string | undefined, filters?: ManagerAccountsExpensesKeyFilters) =>
    [...BASE_KEY, 'list', libraryId ?? 'active', filters ?? {}] as const,
  branchInfo: (libraryId: string | undefined) =>
    [...BASE_KEY, 'branch_info', libraryId ?? 'active'] as const,
} as const;
