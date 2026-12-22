// RESPONSIBILITY: Owner-local constants, bounds, and error codes for security-audit-logs.
// FLOW: controllers/services/repositories -> superadmin-security-audit-logs-constants.ts

export const SUPERADMIN_SECURITY_AUDIT_LOGS_CONSTANTS = Object.freeze({
  ROUTE_PREFIX: 'api/v1/superadmin/security/audit-logs',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
  MAX_PAGE: 10000,
  MAX_FILTER_LENGTH: 120,
  PERMISSIONS: Object.freeze({
    VIEW: 'superadmin.security.audit_logs.view',
  }),
  ERROR_CODES: Object.freeze({
    FORBIDDEN: 'SECURITY.AUDIT_LOGS.FORBIDDEN',
    VALIDATION_FAILED: 'SECURITY.AUDIT_LOGS.VALIDATION_FAILED',
    DATASOURCE_UNAVAILABLE: 'SECURITY.AUDIT_LOGS.DATASOURCE_UNAVAILABLE',
    QUERY_FAILED: 'SECURITY.AUDIT_LOGS.QUERY_FAILED',
  }),
});
