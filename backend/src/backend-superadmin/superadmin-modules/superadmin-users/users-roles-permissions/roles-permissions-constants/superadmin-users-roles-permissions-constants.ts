// RESPONSIBILITY: Route prefix, permission codes, limits and canonical Rule 50 event names for users-roles-permissions & users-security-accounts.
// FLOW: Controllers | Services | Repositories -> superadmin-users-roles-permissions-constants.ts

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

export const SUPERADMIN_USERS_ROLES_EVENTS = {
  CREATED: 'USERS.ROLE.CREATED',
  PERMISSIONS_UPDATED: 'USERS.ROLE.PERMISSIONS_UPDATED',
  DELETED: 'USERS.ROLE.DELETED',
} as const;

export const SUPERADMIN_USERS_SECURITY_EVENTS = {
  LOCKED: 'USERS.SECURITY_ACCOUNT.LOCKED',
  UNLOCKED: 'USERS.SECURITY_ACCOUNT.UNLOCKED',
  ELEVATION_GRANTED: 'USERS.SECURITY_ACCOUNT.ELEVATION_GRANTED',
  PASSWORD_RESET: 'USERS.SECURITY_ACCOUNT.PASSWORD_RESET',
  MFA_RESET: 'USERS.SECURITY_ACCOUNT.MFA_RESET',
  SESSION_REVOKED: 'USERS.SECURITY_ACCOUNT.SESSION_REVOKED',
  ALL_SESSIONS_REVOKED: 'USERS.SECURITY_ACCOUNT.ALL_SESSIONS_REVOKED',
} as const;
