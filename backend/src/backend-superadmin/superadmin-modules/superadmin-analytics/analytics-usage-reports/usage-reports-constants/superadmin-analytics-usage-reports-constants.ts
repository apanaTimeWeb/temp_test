// RESPONSIBILITY: Constants for analytics-usage-reports: route prefixes, permissions, export formats, and error codes.
// FLOW: Controllers / Services / Repositories -> superadmin-analytics-usage-reports-constants

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTE_PREFIX = 'superadmin/analytics/usage-reports';
export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_VERSIONED_ROUTE_PREFIX =
  'api/v1/superadmin/analytics/usage-reports';

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_PERMISSIONS = {
  VIEW: 'superadmin.analytics.view',
} as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS = ['CSV', 'JSON'] as const;
export type SuperadminAnalyticsUsageReportsExportFormat =
  (typeof SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS)[number];

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS = {
  FORBIDDEN: 'ANALYTICS.USAGE_REPORTS.FORBIDDEN',
  VALIDATION: 'ANALYTICS.USAGE_REPORTS.VALIDATION_FAILED',
  INTERNAL: 'ANALYTICS.USAGE_REPORTS.INTERNAL_ERROR',
} as const;
