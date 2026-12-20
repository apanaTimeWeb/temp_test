/** Canonical route and API contract for admin_staff_directory (Rule 11: strictly _ROUTES and _API exports). */
export const ADMIN_STAFF_DIRECTORY_ROUTES = {
  route: '/admin/admin_staff/staff_directory',
  ROOT: '/admin/admin_staff/staff_directory',
  DETAIL: (id: string) => `/admin/admin_staff/staff_directory/${encodeURIComponent(id)}`,
} as const;

export const ADMIN_STAFF_DIRECTORY_API = {
  LIST: '/api/v1/admin/staff_users',
  DETAIL: (id: string) => `/api/v1/admin/staff_users/${encodeURIComponent(id)}`,
  RESET_PASSWORD: (id: string) => `/api/v1/admin/staff_users/${encodeURIComponent(id)}/reset-password`,
  SESSIONS: '/api/v1/admin/staff_users/sessions',
  REVOKE_SESSION: (sessionId: string) => `/api/v1/admin/staff_users/sessions/${encodeURIComponent(sessionId)}`,
  HISTORY: '/api/v1/admin/staff_users/history',
  ACTIVITY: '/api/v1/admin/staff_users/activity',
} as const;
