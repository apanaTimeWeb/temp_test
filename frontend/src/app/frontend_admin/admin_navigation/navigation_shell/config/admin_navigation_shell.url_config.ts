/** Canonical routes and API endpoints owned by admin_navigation/navigation_shell. */
export const ADMIN_NAVIGATION_SHELL_ROUTES = {
  PROFILE: '/admin/admin_settings/settings_profile',
  NOTIFICATION_CENTER: '/admin/admin_communication/communication_notification_center',
} as const;

export const ADMIN_NAVIGATION_SHELL_API = {
  BRANCHES: '/api/v1/admin/navigation/branches',
  NOTIFICATIONS: '/api/v1/admin/navigation/notifications',
  NOTIFICATIONS_MARK_ALL_READ: '/api/v1/admin/navigation/notifications/mark-all-read',
  NOTIFICATION_MARK_READ: (id: string) => `/api/v1/admin/navigation/notifications/${encodeURIComponent(id)}/read`,
} as const;
