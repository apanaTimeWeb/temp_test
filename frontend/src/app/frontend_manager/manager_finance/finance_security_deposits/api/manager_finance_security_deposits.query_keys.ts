export interface ManagerFinanceSecurityDepositsKeyFilters {
  status?: string;
  search?: string;
}

export const MANAGER_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS = {
  all: ['manager', 'finance', 'security_deposits'] as const,
  list: (libraryId: string | undefined, filters?: ManagerFinanceSecurityDepositsKeyFilters) =>
    ['manager', 'finance', 'security_deposits', 'list', libraryId ?? 'active', filters ?? {}] as const,
} as const;
