/** Canonical route and API contract for admin_settings_security (Rule 11: strictly _ROUTES and _API exports). */
export const ADMIN_SETTINGS_SECURITY_ROUTES = {
  ROOT: "/admin/admin_settings/settings_security",
} as const;

export const ADMIN_SETTINGS_SECURITY_API = {
  GET: '/api/v1/admin/settings/security/policy',
  UPDATE: '/api/v1/admin/settings/security/policy',
  FRAUD_ALERTS: '/api/v1/admin/settings/security/fraud-alerts',
  SESSIONS: '/api/v1/admin/settings/security/sessions',
  REVOKE_SESSION: (sessionId: string) => `/api/v1/admin/settings/security/sessions/${encodeURIComponent(sessionId)}`,
  FAILED_LOGINS: '/api/v1/admin/settings/security/failed-logins',
  USERS: '/api/v1/admin/settings/security/users',
  UPDATE_USER_STATUS: (userId: string) => `/api/v1/admin/settings/security/users/${encodeURIComponent(userId)}/status`,
  EVENTS: '/api/v1/admin/settings/security/events',
  MFA_STATUS: '/api/v1/admin/settings/security/mfa/status',
  MFA_SETUP: '/api/v1/admin/settings/security/mfa/setup',
  MFA_VERIFY: '/api/v1/admin/settings/security/mfa/verify',
  MFA_DISABLE: '/api/v1/admin/settings/security/mfa/disable',
} as const;
