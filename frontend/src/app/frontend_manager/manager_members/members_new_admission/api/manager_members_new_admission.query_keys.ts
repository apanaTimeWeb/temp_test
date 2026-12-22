import type { ManagerMembersNewAdmissionTenantScope } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager new admission.
 * Isolates branch-info and admission dropdown options per tenant/branch/user.
 */
export const MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS = {
  all: (scope: ManagerMembersNewAdmissionTenantScope) =>
    ['manager', 'members', 'new_admission', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  branchInfo: (scope: ManagerMembersNewAdmissionTenantScope) =>
    [...MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.all(scope), 'branch_info'] as const,
  options: (scope: ManagerMembersNewAdmissionTenantScope, branchId: string) =>
    [...MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.all(scope), 'options', branchId] as const,
  enquiryPrefill: (scope: ManagerMembersNewAdmissionTenantScope, enquiryId: string) =>
    [...MANAGER_MEMBERS_NEW_ADMISSION_QUERY_KEYS.all(scope), 'enquiry_prefill', enquiryId] as const,
} as const;
