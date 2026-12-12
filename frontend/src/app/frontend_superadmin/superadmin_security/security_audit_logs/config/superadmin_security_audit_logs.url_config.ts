// RESPONSIBILITY: Define canonical route/configuration constants for security audit logs.
// FLOW: Feature/navigation caller -> superadmin_security/security_audit_logs/config/superadmin_security_audit_logs.url_config.ts -> typed constants.
const SUPERADMIN_SECURITY_AUDIT_LOGS_URLS = {
  PAGE: '/superadmin/superadmin_security/security_audit_logs',
  SCREEN: '/superadmin/superadmin_security/security_audit_logs',
  SECURITY_OVERVIEW: '/superadmin/superadmin_security/security_overview',
  DASHBOARD_OVERVIEW: '/superadmin/superadmin_dashboard/dashboard_overview',
} as const;

export const SUPERADMIN_SECURITY_AUDIT_LOGS_ROUTES = {
  SUPERADMIN_SECURITY_AUDIT_LOGS_URLS,
} as const;

export const SUPERADMIN_SECURITY_AUDIT_LOGS_API = {
  LIST: '/api/v1/superadmin/security/audit-logs',
} as const;
