// RESPONSIBILITY: Canonical session-scoped TanStack Query key factory for superadmin_billing/billing_transactions.
import type { BillingTransactionsFilterParams } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/api/superadmin_billing_transactions.api';

export interface BillingTransactionsQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'billing_transactions'] as const;

export const SUPERADMIN_BILLING_TRANSACTIONS_QUERY_KEYS = {
  all: BASE,
  list: () => [...BASE, 'list'] as const,
  scopedAll: (scope: BillingTransactionsQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedList: (scope: BillingTransactionsQueryScope, filters?: BillingTransactionsFilterParams) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'list', filters ?? {}] as const,
} as const;
