import type { ManagerFinanceSubscriptionsTenantScope } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager subscriptions.
 * Isolates subscription lists by tenantId, branchId, and userId.
 */
export const MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS = {
  all: (scope: ManagerFinanceSubscriptionsTenantScope = {}) =>
    ['manager', 'finance', 'subscriptions', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  list: (scope: ManagerFinanceSubscriptionsTenantScope = {}) =>
    [...MANAGER_FINANCE_SUBSCRIPTIONS_QUERY_KEYS.all(scope), 'list'] as const,
} as const;
