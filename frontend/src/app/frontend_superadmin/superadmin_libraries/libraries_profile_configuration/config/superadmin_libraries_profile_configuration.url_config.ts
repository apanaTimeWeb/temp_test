// RESPONSIBILITY: Define canonical route/configuration constants for libraries profile configuration; it does not perform navigation or network I/O itself.
// FLOW: Feature/navigation caller -> superadmin_libraries/libraries_profile_configuration/config/superadmin_libraries_profile_configuration.url_config.ts -> typed constants -> owning route or API caller.
/** Public route contract copied from the domain URL map; no backend endpoints are added. */
const SUPERADMIN_SYSTEM_PROFILE_URLS = {
  PAGE: "/superadmin/superadmin_libraries/libraries_profile_configuration",
  SCREEN: "/superadmin/superadmin_libraries/libraries_profile_configuration",
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
  SECURITY_MFA: '/superadmin/superadmin_security/security_mfa',
  ACTIVE_SESSIONS: '/superadmin/superadmin_security/security_active_sessions',
} as const;


/** Canonical route contract; every value is retained from a pre-existing verified route constant. */
export const SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_ROUTES = {
  SUPERADMIN_SYSTEM_PROFILE_URLS: SUPERADMIN_SYSTEM_PROFILE_URLS
} as const;

/** Verified backend API endpoints for `SuperadminLibrariesProfileConfigurationQueryController` & `CommandController`. */
export const SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_API = {
  getProfile: '/api/v1/superadmin/libraries/profile',
  updateProfile: '/api/v1/superadmin/libraries/profile',
  changePassword: '/api/v1/superadmin/libraries/profile/password',
  revokeSession: (sessionId: string) => `/api/v1/superadmin/libraries/profile/sessions/${encodeURIComponent(sessionId)}`,
  uploadAvatar: '/api/v1/superadmin/libraries/profile/avatar',
  getAvatar: '/api/v1/superadmin/libraries/profile/avatar',
  deleteAvatar: '/api/v1/superadmin/libraries/profile/avatar',
} as const;
