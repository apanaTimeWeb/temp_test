import type { ManagerNavigationTenantScope } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';

/** Tenant-scoped TanStack Query keys for manager navigation notifications, profile, and entitlements. */
export const MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS = {
  all: (scope: ManagerNavigationTenantScope) =>
    ['manager_navigation_navigation', scope.tenantId, scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  lists: (scope: ManagerNavigationTenantScope) =>
    [...MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.all(scope), 'list'] as const,
  notifications: (scope: ManagerNavigationTenantScope) =>
    [...MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.lists(scope), 'header-notifications'] as const,
  profile: (scope: ManagerNavigationTenantScope) =>
    [...MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.all(scope), 'profile'] as const,
  entitlements: (scope: ManagerNavigationTenantScope) =>
    [...MANAGER_NAVIGATION_NAVIGATION_QUERY_KEYS.all(scope), 'entitlements'] as const,
};
