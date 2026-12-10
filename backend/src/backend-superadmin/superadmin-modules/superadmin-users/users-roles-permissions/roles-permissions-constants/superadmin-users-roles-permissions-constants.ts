// RESPONSIBILITY: Route prefix, permission codes, limits and event names for users-roles-permissions.
// FLOW: SuperadminUsersRolesPermissionsCommandController | SuperadminUsersRolesPermissionsQueryController | SuperadminUsersRolesPermissionsRoleCreateService -> superadmin-users-roles-permissions-constants.ts

export const SUPERADMIN_USERS_ROLES_ROUTE_PREFIX = 'superadmin/users/roles-permissions' as const;
export const SUPERADMIN_USERS_ROLES_PERMISSIONS = {
  VIEW: 'superadmin.users.roles.view',
  CREATE: 'superadmin.users.roles.create',
  UPDATE: 'superadmin.users.roles.update',
} as const;
