export interface ManagerFinanceRenewalsListKeyFilters {
  filter?: string;
  search?: string;
}

export const MANAGER_FINANCE_RENEWALS_QUERY_KEYS = {
  all: ['manager', 'finance', 'renewals'] as const,
  list: (libraryId: string | undefined, filters?: ManagerFinanceRenewalsListKeyFilters) =>
    ['manager', 'finance', 'renewals', 'list', libraryId ?? 'active', filters ?? {}] as const,
} as const;
