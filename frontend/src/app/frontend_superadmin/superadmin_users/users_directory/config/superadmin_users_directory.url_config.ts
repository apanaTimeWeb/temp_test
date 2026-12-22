// RESPONSIBILITY: Define canonical route/configuration constants for users directory (Rule 11).
// FLOW: Feature/navigation caller -> superadmin_users/users_directory/config/superadmin_users_directory.url_config.ts -> typed constants.
const SUPERADMIN_USERS_DIRECTORY_URLS = {
  PAGE: '/superadmin/superadmin_users/users_directory',
  SCREEN: '/superadmin/superadmin_users/users_directory',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

const SUPERADMIN_NAVIGATION_ROUTES = {
  security_active_sessions: '/superadmin/superadmin_security/security_active_sessions',
  users_directory: '/superadmin/superadmin_users/users_directory',
  users_roles_permissions: '/superadmin/superadmin_users/users_roles_permissions',
} as const;

export const SUPERADMIN_USERS_DIRECTORY_ROUTES = {
  SUPERADMIN_USERS_DIRECTORY_URLS,
  SUPERADMIN_NAVIGATION_ROUTES,
} as const;

export const SUPERADMIN_USERS_DIRECTORY_API = {
  LIST: '/api/v1/superadmin/users/directory',
  CREATE: '/api/v1/superadmin/users/directory',
  UPDATE: (id: string) => `/api/v1/superadmin/users/directory/${encodeURIComponent(id)}`,
  UPDATE_STATUS: (id: string) => `/api/v1/superadmin/users/directory/${encodeURIComponent(id)}/status`,
  DELETE: (id: string) => `/api/v1/superadmin/users/directory/${encodeURIComponent(id)}`,
  WHATSAPP_DISPATCH: '/api/v1/superadmin/users/directory/whatsapp-dispatch',
  LIBRARIES_LIST: '/api/v1/superadmin/users/directory/libraries',
} as const;
