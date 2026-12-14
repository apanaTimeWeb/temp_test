import type { ManagerMembersGroupAdmissionTenantScope } from '@/app/frontend_manager/manager_members/members_group_admission/types/ManagerMembersGroupAdmissionTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager group admission.
 * Isolates batch list and branch admission options per tenant/branch/user.
 */
export const MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS = {
  all: (scope: ManagerMembersGroupAdmissionTenantScope) =>
    ['manager', 'members', 'group_admission', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  batches: (scope: ManagerMembersGroupAdmissionTenantScope) =>
    [...MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.all(scope), 'batches'] as const,
  options: (scope: ManagerMembersGroupAdmissionTenantScope) =>
    [...MANAGER_MEMBERS_GROUP_ADMISSION_QUERY_KEYS.all(scope), 'options'] as const,
} as const;
