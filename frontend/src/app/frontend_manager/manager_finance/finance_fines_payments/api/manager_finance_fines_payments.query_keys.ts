export interface ManagerFinanceFinesPaymentsKeyFilters {
  status?: string;
  search?: string;
}

export const MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS = {
  all: ['manager', 'finance', 'fines_payments'] as const,
  list: (libraryId: string | undefined, filters?: ManagerFinanceFinesPaymentsKeyFilters) =>
    ['manager', 'finance', 'fines_payments', 'list', libraryId ?? 'active', filters ?? {}] as const,
} as const;
