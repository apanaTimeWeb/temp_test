// RESPONSIBILITY: Define canonical route/configuration constants for security active sessions; it does not perform navigation or network I/O itself.
// FLOW: Feature/navigation caller -> superadmin_security/security_active_sessions/config/superadmin_security_active_sessions.url_config.ts -> typed constants -> owning route or API caller.
/** Public route contract for the Active Sessions autonomous workflow; no API contract is inferred. */
const SUPERADMIN_SECURITY_ACTIVE_SESSIONS_URLS = {
  PAGE: '/superadmin/superadmin_security/security_active_sessions',
  SCREEN: '/superadmin/superadmin_security/security_active_sessions',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;


/** Canonical route contract; every value is retained from a pre-existing verified route constant. */
export const SUPERADMIN_SECURITY_ACTIVE_SESSIONS_ROUTES = {
  SUPERADMIN_SECURITY_ACTIVE_SESSIONS_URLS: SUPERADMIN_SECURITY_ACTIVE_SESSIONS_URLS
} as const;

export const SUPERADMIN_SECURITY_ACTIVE_SESSIONS_API = {
  LIST: '/api/v1/superadmin/security/active-sessions',
  REVOKE: (sessionId: string) => `/api/v1/superadmin/security/active-sessions/${encodeURIComponent(sessionId)}`,
  REVOKE_ALL: '/api/v1/superadmin/security/active-sessions/revoke-all',
} as const;

/** Leaf-local navigation route map copied verbatim from this page client. Route values are source-observed and must not imply backend behavior. */
export const SUPERADMIN_NAVIGATION_ROUTES = {
  security_active_sessions: '/superadmin/superadmin_security/security_active_sessions',
  security_ip_firewall: '/superadmin/superadmin_security/security_ip_firewall',
  security_login_security: '/superadmin/superadmin_security/security_login_security',
  security_mfa: '/superadmin/superadmin_security/security_mfa',
  security_password_policy: '/superadmin/superadmin_security/security_password_policy',
  security_threats: '/superadmin/superadmin_security/security_threats',
} as const;
