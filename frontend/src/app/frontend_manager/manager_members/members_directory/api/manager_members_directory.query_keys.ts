import type {
  ManagerMembersDirectoryQueryParams,
  ManagerMembersDirectoryTenantScope,
} from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryTypes';

/**
 * Tenant-scoped TanStack Query key factory for manager members directory.
 * Preserves tenantId, branchId, userId, query params, and entity IDs so caches never collide.
 */
export const MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS = {
  all: (scope: ManagerMembersDirectoryTenantScope) =>
    ['manager', 'members', 'directory', scope.tenantId ?? 'default', scope.branchId ?? 'default', scope.userId ?? 'default'] as const,
  lists: (scope: ManagerMembersDirectoryTenantScope) =>
    [...MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.all(scope), 'list'] as const,
  list: (scope: ManagerMembersDirectoryTenantScope, params: ManagerMembersDirectoryQueryParams = {}) =>
    [...MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.lists(scope), params] as const,
  details: (scope: ManagerMembersDirectoryTenantScope) =>
    [...MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.all(scope), 'detail'] as const,
  detail: (scope: ManagerMembersDirectoryTenantScope, id: string) =>
    [...MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.details(scope), id] as const,
  editOptions: (scope: ManagerMembersDirectoryTenantScope, includeMemberId?: string) =>
    [...MANAGER_MEMBERS_DIRECTORY_QUERY_KEYS.all(scope), 'edit_options', includeMemberId ?? 'all'] as const,
} as const;
