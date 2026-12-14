export interface ManagerFinanceAutoSuspendKeyFilters {
  status?: string;
  search?: string;
}

export const MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS = {
  all: ['manager', 'finance', 'auto_suspend'] as const,
  list: (libraryId: string | undefined, filters?: ManagerFinanceAutoSuspendKeyFilters) =>
    ['manager', 'finance', 'auto_suspend', 'list', libraryId ?? 'active', filters ?? {}] as const,
} as const;
