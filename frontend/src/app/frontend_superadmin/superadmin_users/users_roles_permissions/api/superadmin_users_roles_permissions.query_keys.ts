// RESPONSIBILITY: Define the typed query-key namespace for users roles permissions.
// FLOW: Feature caller -> superadmin_users/users_roles_permissions/api/superadmin_users_roles_permissions.query_keys.ts -> TanStack Query keys

export const SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS = {
  all: ['superadmin', 'superadmin_users', 'users_roles_permissions'] as const,
  lists: () => [...SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.all, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.lists(), filters] as const,
  usersLists: () => [...SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.all, 'users'] as const,
  usersList: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.usersLists(), filters] as const,
  details: () => [...SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...SUPERADMIN_USERS_ROLES_PERMISSIONS_QUERY_KEYS.details(), id] as const,
} as const;
