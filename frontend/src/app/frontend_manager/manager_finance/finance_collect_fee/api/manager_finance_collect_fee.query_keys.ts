import type { ManagerFinanceCollectFeeTenantScope } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager fee collection.
 * Isolates student lookup queries by tenantId, branchId, userId, and search query.
 */
export const MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS = {
  all: (scope: ManagerFinanceCollectFeeTenantScope = {}) =>
    ['manager', 'finance', 'collect_fee', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  lookup: (query: string, scope: ManagerFinanceCollectFeeTenantScope = {}) =>
    [...MANAGER_FINANCE_COLLECT_FEE_QUERY_KEYS.all(scope), 'lookup', query.trim().toLowerCase()] as const,
} as const;
