// RESPONSIBILITY: Route prefix, permission codes, limits and event names for users-roles-permissions & users-security-accounts.
// FLOW: Controllers | Services -> superadmin-users-roles-permissions-constants.ts

export const SUPERADMIN_USERS_ROLES_ROUTE_PREFIX = 'superadmin/users/roles-permissions' as const;
export const SUPERADMIN_USERS_SECURITY_ACCOUNTS_ROUTE_PREFIX = 'superadmin/users/security-accounts' as const;

export const SUPERADMIN_USERS_ROLES_PERMISSIONS = {
  VIEW: 'superadmin.users.roles.view',
  CREATE: 'superadmin.users.roles.create',
  UPDATE: 'superadmin.users.roles.update',
} as const;

export const SUPERADMIN_USERS_SECURITY_PERMISSIONS = {
  LOCK: 'superadmin.users.security_accounts.lock',
  ELEVATE: 'superadmin.users.security_accounts.elevate',
} as const;
