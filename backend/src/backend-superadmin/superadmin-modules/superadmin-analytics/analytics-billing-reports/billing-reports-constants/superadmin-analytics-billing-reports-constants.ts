// RESPONSIBILITY: Centralized constants, permissions, formats, and error codes for analytics-billing-reports (Rule 5, Rule 64).
// FLOW: analytics-billing-reports controllers/services/exceptions -> superadmin-analytics-billing-reports-constants.ts

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTE_PREFIX =
  'superadmin/analytics/billing-reports';

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_PERMISSIONS = {
  VIEW: 'superadmin.analytics.view',
  EXPORT: 'superadmin.analytics.view',
} as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_EXPORT_FORMATS = ['CSV', 'JSON'] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS = {
  FORBIDDEN: 'ANALYTICS.BILLING_REPORTS.FORBIDDEN',
  VALIDATION_FAILED: 'ANALYTICS.BILLING_REPORTS.VALIDATION_FAILED',
  QUERY_FAILED: 'ANALYTICS.BILLING_REPORTS.QUERY_FAILED',
} as const;
