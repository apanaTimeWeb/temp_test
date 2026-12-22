// RESPONSIBILITY: Centralized constants, permissions, formats, event names, limits, sort allowlists, and safe messages for analytics-security-reports (Rule 5, Rule 64, Rule 92).
// FLOW: analytics-security-reports controllers/services/repositories/mappers/exceptions -> superadmin-analytics-security-reports-constants.ts

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTE_PREFIX =
  'superadmin/analytics/security-reports';

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MODULE_NAME =
  'superadmin-analytics-security-reports';

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PERMISSIONS = {
  VIEW: 'superadmin.analytics.view',
  EXPORT: 'superadmin.analytics.view',
} as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EXPORT_FORMATS = ['CSV', 'JSON'] as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_UI_EXPORT_FORMATS = [
  'excel',
  'pdf',
  'csv',
  'print',
  'download',
  'json',
] as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_DATE_RANGES = [
  'today',
  'last_7_days',
  'last_30_days',
  'last_90_days',
  'this_year',
  'all_time',
  'TODAY',
  'THIS_WEEK',
  'THIS_MONTH',
  'LAST_MONTH',
  'THIS_YEAR',
  'LAST_30_DAYS',
  'LAST_90_DAYS',
  'ALL_TIME',
] as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENT_TYPES = [
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'ACCOUNT_LOCKED',
  'PERMISSION_CHANGED',
  'DATA_EXPORTED',
  'SUSPICIOUS_ACTIVITY',
] as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SEVERITIES = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
] as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_PAYMENT_STATUSES = [
  'PAID',
  'PENDING',
  'OVERDUE',
] as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SORT_FIELDS = [
  'timestamp',
  'severity',
  'eventType',
  'ipAddress',
] as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SORT_COLUMN_MAP: Readonly<Record<string, string>> = {
  timestamp: 'occurred_at',
  severity: 'severity',
  eventType: 'event_type',
  ipAddress: 'ip_address',
};

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  EXPORT_MAX_ROWS: 100,
  TREND_MAX_DAYS: 30,
  FILTER_MAX_OPTIONS: 200,
  PLAN_FILTER_MAX_OPTIONS: 100,
} as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_EVENTS = {
  EXPORTED: 'ANALYTICS.SECURITY_REPORT.EXPORTED',
} as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_AUDIT_OPERATIONS = {
  EXPORTED: 'ANALYTICS_SECURITY_REPORT_EXPORTED',
  RESOURCE_TYPE: 'analytics_security_report',
} as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ERRORS = {
  FORBIDDEN: 'ANALYTICS.SECURITY_REPORTS.FORBIDDEN',
  VALIDATION_FAILED: 'ANALYTICS.SECURITY_REPORTS.VALIDATION_FAILED',
  QUERY_FAILED: 'ANALYTICS.SECURITY_REPORTS.QUERY_FAILED',
  EXPORT_FAILED: 'ANALYTICS.SECURITY_REPORTS.EXPORT_FAILED',
} as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_MESSAGE_KEYS = {
  FORBIDDEN: 'securityReports.errors.forbidden',
  VALIDATION_FAILED: 'securityReports.errors.validationFailed',
  QUERY_FAILED: 'securityReports.errors.queryFailed',
  EXPORT_FAILED: 'securityReports.errors.exportFailed',
  EXPORT_COMPLETED: 'securityReports.messages.exportCompleted',
} as const;

export const SUPERADMIN_ANALYTICS_SECURITY_REPORTS_SAFE_MESSAGES = {
  FORBIDDEN: 'Insufficient permissions for security analytics reports.',
  VALIDATION_FAILED: 'Invalid security analytics report parameters.',
  DB_UNAVAILABLE: 'Security analytics data service is temporarily unavailable.',
  QUERY_FAILED: 'Unable to load security analytics report at this time.',
  EXPORT_AUDIT_FAILED: 'Unable to record security analytics export audit trail.',
  SERVICE_UNAVAILABLE: 'Security analytics repositories are not available.',
} as const;

export const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const UUID_OR_ALL_REGEX =
  /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;
