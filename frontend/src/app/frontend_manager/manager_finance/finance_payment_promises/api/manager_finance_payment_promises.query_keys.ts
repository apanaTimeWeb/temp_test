export interface ManagerFinancePaymentPromisesKeyFilters {
  status?: string;
  search?: string;
}

export const MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS = {
  all: ['manager', 'finance', 'payment_promises'] as const,
  list: (libraryId: string | undefined, filters?: ManagerFinancePaymentPromisesKeyFilters) =>
    ['manager', 'finance', 'payment_promises', 'list', libraryId ?? 'active', filters ?? {}] as const,
} as const;
