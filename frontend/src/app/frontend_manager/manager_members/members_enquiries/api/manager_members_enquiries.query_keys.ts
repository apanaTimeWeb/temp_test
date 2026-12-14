import type { ManagerMembersEnquiriesTenantScope } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager enquiries CRM.
 * Preserves tenantId, branchId, userId, and enquiry ID so caches remain isolated.
 */
export const MANAGER_CRM_QUERY_KEYS = {
  all: (scope: ManagerMembersEnquiriesTenantScope = {}) =>
    ['manager_enquiries', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  enquiries: (scope: ManagerMembersEnquiriesTenantScope = {}) =>
    [...MANAGER_CRM_QUERY_KEYS.all(scope), 'enquiries'] as const,
  enquiry: (id: string, scope: ManagerMembersEnquiriesTenantScope = {}) =>
    [...MANAGER_CRM_QUERY_KEYS.all(scope), 'enquiries', id] as const,
} as const;
