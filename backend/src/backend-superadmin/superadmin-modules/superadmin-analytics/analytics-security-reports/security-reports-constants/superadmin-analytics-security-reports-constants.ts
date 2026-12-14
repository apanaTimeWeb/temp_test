// RESPONSIBILITY: Centralized constants, permissions, formats, and error codes for analytics-security-reports (Rule 5, Rule 64).
// FLOW: analytics-security-reports controllers/services/exceptions -> superadmin-analytics-security-reports-constants.ts

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTE_PREFIX =
  'superadmin/analytics/security-reports';

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PERMISSIONS = {
  VIEW: 'superadmin.analytics.view',
  EXPORT: 'superadmin.analytics.view',
} as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS = ['CSV', 'JSON'] as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS = {
  FORBIDDEN: 'ANALYTICS.SECURITY_REPORTS.FORBIDDEN',
  VALIDATION_FAILED: 'ANALYTICS.SECURITY_REPORTS.VALIDATION_FAILED',
  QUERY_FAILED: 'ANALYTICS.SECURITY_REPORTS.QUERY_FAILED',
} as const;
