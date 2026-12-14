export interface ManagerAccountsExpensesKeyFilters {
  category?: string;
  search?: string;
}

export const MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS = {
  all: ['manager', 'accounts_assets', 'expenses'] as const,
  list: (libraryId: string | undefined, filters?: ManagerAccountsExpensesKeyFilters) =>
    ['manager', 'accounts_assets', 'expenses', 'list', libraryId ?? 'active', filters ?? {}] as const,
  branchInfo: (libraryId: string | undefined) =>
    ['manager', 'accounts_assets', 'expenses', 'branch_info', libraryId ?? 'active'] as const,
} as const;
