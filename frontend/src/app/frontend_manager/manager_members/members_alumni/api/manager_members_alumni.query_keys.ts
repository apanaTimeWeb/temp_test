import type { ManagerMembersAlumniTenantScope } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager alumni directory.
 * Isolates alumni records and active member options per tenant/branch/user.
 */
export const MANAGER_MEMBERS_ALUMNI_QUERY_KEYS = {
  all: (scope: ManagerMembersAlumniTenantScope = {}) =>
    ['manager', 'members', 'alumni', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  records: (scope: ManagerMembersAlumniTenantScope = {}) =>
    [...MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.all(scope), 'records'] as const,
  activeMembers: (scope: ManagerMembersAlumniTenantScope = {}) =>
    [...MANAGER_MEMBERS_ALUMNI_QUERY_KEYS.all(scope), 'active_members'] as const,
} as const;
