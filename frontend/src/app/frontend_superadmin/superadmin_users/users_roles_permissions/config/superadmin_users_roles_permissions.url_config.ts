// RESPONSIBILITY: Define canonical route/configuration constants for users roles permissions; it does not perform navigation or network I/O itself.
// FLOW: Feature/navigation caller -> superadmin_users/users_roles_permissions/config/superadmin_users_roles_permissions.url_config.ts -> typed constants -> owning route or API caller.
/** Public route contract for the Roles & Permissions autonomous workflow. */
const SUPERADMIN_USERS_ROLES_PERMISSIONS_URLS = {
  PAGE: '/superadmin/superadmin_users/users_roles_permissions',
  SCREEN: '/superadmin/superadmin_users/users_roles_permissions',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_USERS_ROLES_PERMISSIONS_ROUTES = {
  SUPERADMIN_USERS_ROLES_PERMISSIONS_URLS,
} as const;

export const SUPERADMIN_USERS_ROLES_PERMISSIONS_API = {
  LIST: '/api/v1/superadmin/users/roles-permissions',
  CREATE_ROLE: '/api/v1/superadmin/users/roles-permissions',
  UPDATE_MATRIX: '/api/v1/superadmin/users/roles-permissions/matrix',
  DELETE_ROLE: (roleKey: string) => `/api/v1/superadmin/users/roles-permissions/${encodeURIComponent(roleKey)}`,
  USERS_DIRECTORY: '/api/v1/superadmin/users/roles-permissions/users',
  LOCK_ACCOUNT: '/api/v1/superadmin/users/security-accounts/lock',
  TEMP_ELEVATION: '/api/v1/superadmin/users/security-accounts/temp-elevation',
  PASSWORD_RESET: '/api/v1/superadmin/users/security-accounts/password-reset',
  RESET_MFA: '/api/v1/superadmin/users/security-accounts/reset-mfa',
  REVOKE_SESSION: '/api/v1/superadmin/users/security-accounts/sessions/revoke',
  REVOKE_ALL_SESSIONS: '/api/v1/superadmin/users/security-accounts/sessions/revoke-all',
} as const;

export const SUPERADMIN_NAVIGATION_ROUTES = {
  security_active_sessions: '/superadmin/superadmin_security/security_active_sessions',
  users_directory: '/superadmin/superadmin_users/users_directory',
  users_roles_permissions: '/superadmin/superadmin_users/users_roles_permissions',
} as const;
