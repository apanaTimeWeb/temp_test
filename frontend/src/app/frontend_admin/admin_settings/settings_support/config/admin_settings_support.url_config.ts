/** Canonical route and API contract for admin_settings_support (Rule 11: strictly _ROUTES and _API exports). */
export const ADMIN_SETTINGS_SUPPORT_ROUTES = { ROOT: '/admin/admin_settings/settings_support' } as const;

export const ADMIN_SETTINGS_SUPPORT_API = {
  LIST: '/api/v1/admin/support',
  CREATE: '/api/v1/admin/support',
  ANNOUNCEMENTS: '/api/v1/admin/support/announcements',
  DETAIL: (id: string) => `/api/v1/admin/support/${encodeURIComponent(id)}`,
} as const;
