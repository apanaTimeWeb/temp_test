// RESPONSIBILITY: Canonical TanStack Query key factory for superadmin_billing/billing_transactions.
export const SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS = {
  all: ['superadmin', 'billing_transactions'] as const,
  list: () => [...SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS.all, 'list'] as const,
} as const;
