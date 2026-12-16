// RESPONSIBILITY: Define canonical route and verified API endpoint constants for security threats.
// FLOW: Feature/navigation caller -> superadmin_security/security_threats/config/superadmin_security_threats.url_config.ts -> typed constants

const SUPERADMIN_SECURITY_AUDIT_THREATS_URLS = {
  PAGE: '/superadmin/superadmin_security/security_threats',
  SCREEN: '/superadmin/superadmin_security/security_threats',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_SECURITY_THREATS_ROUTES = {
  SUPERADMIN_SECURITY_AUDIT_THREATS_URLS,
} as const;

export const SUPERADMIN_SECURITY_THREATS_API = {
  LIST: '/api/v1/superadmin/security/threats',
  CREATE: '/api/v1/superadmin/security/threats',
  MITIGATE: (id: string | number) =>
    `/api/v1/superadmin/security/threats/${encodeURIComponent(String(id))}/mitigate`,
} as const;

export const SUPERADMIN_NAVIGATION_ROUTES = {
  security_active_sessions: '/superadmin/superadmin_security/security_active_sessions',
  security_ip_firewall: '/superadmin/superadmin_security/security_ip_firewall',
  security_login_security: '/superadmin/superadmin_security/security_login_security',
  security_mfa: '/superadmin/superadmin_security/security_mfa',
  security_password_policy: '/superadmin/superadmin_security/security_password_policy',
  security_threats: '/superadmin/superadmin_security/security_threats',
} as const;
