// RESPONSIBILITY: Canonical session-scoped query-key namespace for users_roles_permissions.
// FLOW: Feature caller -> superadmin_users_roles_permissions.query_keys.ts -> TanStack Query keys.
export interface RolesPermissionsQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_users', 'users_roles_permissions'] as const;

export const SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  usersLists: () => [...BASE, 'users'] as const,
  usersList: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'users', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (scope: RolesPermissionsQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedList: (
    scope: RolesPermissionsQueryScope,
    filters: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'list', filters] as const,
  scopedUsersList: (
    scope: RolesPermissionsQueryScope,
    filters: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'users', filters] as const,
} as const;
