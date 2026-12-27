/** Canonical route and API contract for admin_settings_profile (Rule 11: strictly _ROUTES and _API exports). */
export const ADMIN_SETTINGS_PROFILE_ROUTES = {
  ROOT: "/admin/admin_settings/settings_profile",
  SUBSCRIPTION_SUPPORT: "/admin/admin_settings/settings_support?topic=upgrade",
  BRANCHES: "/admin/admin_settings/settings_branches",
  SECURITY: "/admin/admin_settings/settings_security",
  DASHBOARD: "/admin/admin_dashboard/dashboard_overview",
} as const;

export const ADMIN_SETTINGS_PROFILE_API = {
  GET: '/api/v1/admin/settings/profile',
  UPDATE: '/api/v1/admin/settings/profile',
  UPDATE_ACCOUNT: '/api/v1/admin/settings/profile/account',
  CHANGE_PASSWORD: '/api/v1/admin/settings/profile/password',
  SUBSCRIPTION: '/api/v1/admin/settings/profile/subscription',
  SESSIONS: '/api/v1/admin/settings/profile/sessions',
  REVOKE_SESSION: (sessionId: string) => `/api/v1/admin/settings/profile/sessions/${encodeURIComponent(sessionId)}`,
  HISTORY: '/api/v1/admin/settings/profile/history',
} as const;
