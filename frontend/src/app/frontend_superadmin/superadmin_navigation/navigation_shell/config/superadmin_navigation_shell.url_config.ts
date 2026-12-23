// RESPONSIBILITY: Define canonical route/configuration constants for navigation shell; it does not perform navigation or network I/O itself.
// FLOW: Feature/navigation caller -> superadmin_navigation/navigation_shell/config/superadmin_navigation_shell.url_config.ts -> typed constants -> owning route or API caller.

/** Canonical route contract; retains only active routes consumed by navigation_shell. */
export const SUPERADMIN_NAVIGATION_SHELL_ROUTES = {
  SUPERADMIN_NAVIGATION_URLS: {
    AUTH_LOGIN: '/auth/login',
    FORBIDDEN: '/403',
  },
  SUPERADMIN_NAVIGATION_SHELL_URLS: {
    AUTH_LOGIN: '/auth/login',
    FORBIDDEN: '/403',
  },
  SUPERADMIN_DASHBOARD_URLS: {
    PAGE: '/superadmin/superadmin_dashboard',
    OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
  },
} as const;

/** Verified 1:1 API endpoints owned exclusively by superadmin-navigation/navigation-shell. */
export const SUPERADMIN_NAVIGATION_SHELL_API = {
  context: '/api/v1/superadmin/navigation/shell/context',
  alerts: '/api/v1/superadmin/navigation/shell/alerts',
  markAlertRead: (id: string) =>
    `/api/v1/superadmin/navigation/shell/alerts/${encodeURIComponent(id)}/read`,
  markAllAlertsRead: '/api/v1/superadmin/navigation/shell/alerts/read-all',
  preferences: '/api/v1/superadmin/navigation/shell/preferences',
  signOut: '/api/v1/superadmin/navigation/shell/sign-out',
} as const;
