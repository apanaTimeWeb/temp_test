import type { ManagerMembersIdCardGeneratorTenantScope } from '@/app/frontend_manager/manager_members/members_id_card_generator/types/ManagerMembersIdCardGeneratorTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager ID card generator.
 * Isolates student directory and detail caches per tenant, branch, and user.
 */
export const MANAGER_STUDENTS_QUERY_KEYS = {
  all: (scope: ManagerMembersIdCardGeneratorTenantScope = {}) =>
    ['manager_id_card_generator', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  list: (scope: ManagerMembersIdCardGeneratorTenantScope = {}) =>
    [...MANAGER_STUDENTS_QUERY_KEYS.all(scope), 'list'] as const,
  detail: (id: string, scope: ManagerMembersIdCardGeneratorTenantScope = {}) =>
    [...MANAGER_STUDENTS_QUERY_KEYS.all(scope), 'detail', id] as const,
} as const;
