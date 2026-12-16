// RESPONSIBILITY: Define canonical route/configuration constants for users directory; it does not perform navigation or network I/O itself.
// FLOW: Feature/navigation caller -> superadmin_users/users_directory/config/superadmin_users_directory.url_config.ts -> typed constants -> owning route or API caller.
/** Public route contract for the All Users autonomous workflow. */
const SUPERADMIN_USERS_DIRECTORY_URLS = {
  PAGE: '/superadmin/superadmin_users/users_directory',
  SCREEN: '/superadmin/superadmin_users/users_directory',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_USERS_DIRECTORY_ROUTES = {
  SUPERADMIN_USERS_DIRECTORY_URLS,
} as const;

export const SUPERADMIN_USERS_DIRECTORY_API = {
  LIST: '/api/v1/superadmin/users/directory',
  CREATE: '/api/v1/superadmin/users/directory',
  UPDATE: (id: string) => `/api/v1/superadmin/users/directory/${id}`,
  UPDATE_STATUS: (id: string) => `/api/v1/superadmin/users/directory/${id}/status`,
  DELETE: (id: string) => `/api/v1/superadmin/users/directory/${id}`,
  WHATSAPP_DISPATCH: '/api/v1/superadmin/users/directory/whatsapp-dispatch',
  LIBRARIES_LIST: '/api/v1/superadmin/users/directory/libraries',
} as const;

export const SUPERADMIN_NAVIGATION_ROUTES = {
  security_active_sessions: '/superadmin/superadmin_security/security_active_sessions',
  users_directory: '/superadmin/superadmin_users/users_directory',
  users_roles_permissions: '/superadmin/superadmin_users/users_roles_permissions',
} as const;
