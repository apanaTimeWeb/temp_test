// RESPONSIBILITY: Constants for analytics-usage-reports: route prefixes, permissions, formats, presets, sort map, limits, events, and safe messages (Rule 5, Rule 64, Rule 92).
// FLOW: Controllers / Services / Repositories / Mappers / Exceptions -> superadmin-analytics-usage-reports-constants.ts

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTE_PREFIX = 'superadmin/analytics/usage-reports';
export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_VERSIONED_ROUTE_PREFIX =
  'api/v1/superadmin/analytics/usage-reports';
export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_MODULE_NAME = 'superadmin-analytics-usage-reports';

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_PERMISSIONS = {
  VIEW: 'superadmin.analytics.view',
  EXPORT: 'superadmin.analytics.view',
} as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS = ['CSV', 'JSON'] as const;
export type SuperadminAnalyticsUsageReportsExportFormat =
  (typeof SUPERADMIN_ANALYTICS_USAGE_REPORTS_EXPORT_FORMATS)[number];

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_UI_EXPORT_FORMATS = [
  'excel',
  'pdf',
  'csv',
  'print',
  'download',
  'json',
] as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_DATE_RANGES = [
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

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_STATUSES = [
  'ACTIVE',
  'PROVISIONING',
  'SUSPENDED',
  'DORMANT',
] as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_PAYMENT_STATUSES = [
  'PAID',
  'PENDING',
  'OVERDUE',
] as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_SORT_FIELDS = [
  'apiCalls',
  'storageMb',
  'membersCount',
  'libraryName',
  'lastActiveDate',
] as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_SORT_COLUMN_MAP: Readonly<Record<string, string>> = {
  apiCalls: 'COALESCE(act.api_calls, 0)',
  storageMb: 'COALESCE(p.storage_limit_bytes, 0)',
  membersCount: 'COALESCE(p.member_limit, 0)',
  libraryName: 'l.name',
  lastActiveDate: 'l.updated_at',
};

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  EXPORT_MAX_ROWS: 100,
  TREND_MAX_DAYS: 30,
  FILTER_MAX_OPTIONS: 200,
  PLAN_FILTER_MAX_OPTIONS: 100,
  DEFAULT_STORAGE_QUOTA_GB: 100,
  MIN_API_QUOTA_LIMIT: 1000,
} as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_EVENTS = {
  EXPORTED: 'ANALYTICS.USAGE_REPORT.EXPORTED',
} as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_AUDIT_OPERATIONS = {
  EXPORTED: 'ANALYTICS_USAGE_REPORT_EXPORTED',
  RESOURCE_TYPE: 'analytics_usage_report',
} as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_ERRORS = {
  FORBIDDEN: 'ANALYTICS.USAGE_REPORTS.FORBIDDEN',
  VALIDATION: 'ANALYTICS.USAGE_REPORTS.VALIDATION_FAILED',
  INTERNAL: 'ANALYTICS.USAGE_REPORTS.INTERNAL_ERROR',
} as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_MESSAGE_KEYS = {
  FORBIDDEN: 'usageReports.errors.forbidden',
  VALIDATION: 'usageReports.errors.validationFailed',
  INTERNAL: 'usageReports.errors.internalError',
  EXPORT_COMPLETED: 'usageReports.messages.exportCompleted',
} as const;

export const SUPERADMIN_ANALYTICS_USAGE_REPORTS_SAFE_MESSAGES = {
  FORBIDDEN: 'Missing required permission for usage analytics reports.',
  VALIDATION: 'Invalid usage report filter parameters.',
  DB_UNAVAILABLE: 'Usage analytics data service is temporarily unavailable.',
  QUERY_FAILED: 'Unable to load usage analytics report at this time.',
  EXPORT_AUDIT_FAILED: 'Unable to record usage analytics export audit trail.',
  SERVICE_UNAVAILABLE: 'Usage analytics repositories are not available.',
} as const;

export const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const UUID_OR_ALL_REGEX =
  /^(ALL|[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;
