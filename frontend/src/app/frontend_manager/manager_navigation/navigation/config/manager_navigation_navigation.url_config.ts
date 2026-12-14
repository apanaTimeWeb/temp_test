/** Canonical URL contract for the manager role shell. Business destinations below are verified against their owning leaf route configs. */
const ROOT = '/frontend_manager' as const;
const PUBLIC_ROOT = '/manager' as const;

export const MANAGER_NAVIGATION_NAVIGATION_ROUTES = {
  ROOT,
  root: ROOT,
  PUBLIC_ROOT,
  publicRoot: PUBLIC_ROOT,
  LOGIN: '/auth/login',
  DASHBOARD: '/frontend_manager/manager_dashboard/dashboard_overview',
  HELP_SUPPORT: '/frontend_manager/manager_settings/settings_help_support',
  NOTIFICATIONS: '/frontend_manager/manager_communication/communication_notification_center',
} as const;

/** Notification endpoints for the manager navigation header bell popover. */
export const MANAGER_NAVIGATION_NAVIGATION_API = {
  NOTIFICATIONS_LIST: '/api/v1/manager/communication/notifications',
  NOTIFICATION_READ: (id: string) =>
    `/api/v1/manager/communication/notifications/${encodeURIComponent(id)}/read`,
  NOTIFICATIONS_CLEAR_ALL: '/api/v1/manager/communication/notifications/clear-all',
} as const;
