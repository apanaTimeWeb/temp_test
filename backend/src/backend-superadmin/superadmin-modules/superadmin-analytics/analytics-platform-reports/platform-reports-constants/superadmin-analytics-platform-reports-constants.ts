// RESPONSIBILITY: Centralized constants, permissions, formats, and error codes for analytics-platform-reports (Rule 5, Rule 64).
// FLOW: analytics-platform-reports controllers/services/exceptions -> superadmin-analytics-platform-reports-constants.ts

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTE_PREFIX =
  'superadmin/analytics/platform-reports';

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PERMISSIONS = {
  VIEW: 'superadmin.analytics.view',
  EXPORT: 'superadmin.analytics.view',
} as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS = ['CSV', 'JSON'] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS = {
  FORBIDDEN: 'ANALYTICS.PLATFORM_REPORTS.FORBIDDEN',
  VALIDATION_FAILED: 'ANALYTICS.PLATFORM_REPORTS.VALIDATION_FAILED',
  QUERY_FAILED: 'ANALYTICS.PLATFORM_REPORTS.QUERY_FAILED',
} as const;
