// RESPONSIBILITY: Centralized constants, permissions, enums, event names, limits, and sort allowlist for analytics-platform-reports (Rule 5, Rule 50, Rule 64, Rule 92, Rule 95).
// FLOW: analytics-platform-reports controllers/services/dto/mappers/repositories -> superadmin-analytics-platform-reports-constants.ts

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTE_PREFIX =
  'superadmin/analytics/platform-reports' as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PERMISSIONS = {
  VIEW: 'superadmin.analytics.view',
  EXPORT: 'superadmin.analytics.view',
} as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EVENTS = {
  EXPORTED: 'ANALYTICS.PLATFORM_REPORT.EXPORTED',
} as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_EXPORT_FORMATS = ['CSV', 'JSON'] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_FRONTEND_EXPORT_FORMATS = [
  'excel',
  'pdf',
  'csv',
  'print',
  'download',
  'json',
] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES = [
  'ACTIVE',
  'SUSPENDED',
  'INACTIVE',
  'CHURNED',
] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_STATUS_FILTERS = [
  'ALL',
  ...SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ACCOUNT_STATUSES,
  'TRIAL',
  'DRAFT',
  'MAINTENANCE',
] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES = [
  'PAID',
  'PENDING',
  'FAILED',
  'OVERDUE',
] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUS_FILTERS = [
  'ALL',
  ...SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_PAYMENT_STATUSES,
] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_DATE_RANGES = [
  'today',
  'last_7_days',
  'last_30_days',
  'last_90_days',
  'this_year',
  'all_time',
] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_FIELDS = [
  'createdDate',
  'libraryName',
  'libraryCode',
  'status',
  'lastActiveDate',
] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_ORDERS = ['asc', 'desc'] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_OUTPUT_FORMATS = ['json', 'rag'] as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_LIBRARY_OPTIONS: 200,
  MAX_BRANCH_OPTIONS: 200,
  MAX_ADMIN_OPTIONS: 200,
  MAX_PLAN_OPTIONS: 100,
  MAX_SEARCH_LENGTH: 100,
  MAX_FILTER_TEXT_LENGTH: 100,
  MAX_BRANCH_TEXT_LENGTH: 120,
  MAX_IDEMPOTENCY_KEY_LENGTH: 128,
} as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SORT_COLUMN_MAP: Readonly<Record<string, string>> = {
  createdDate: 'l.created_at',
  lastActiveDate: 'l.updated_at',
  libraryName: 'l.name',
  libraryCode: 'l.code',
  status: 'l.status',
};

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS = {
  FORBIDDEN: 'ANALYTICS.PLATFORM_REPORTS.FORBIDDEN',
  VALIDATION_FAILED: 'ANALYTICS.PLATFORM_REPORTS.VALIDATION_FAILED',
  QUERY_FAILED: 'ANALYTICS.PLATFORM_REPORTS.QUERY_FAILED',
  EXPORT_AUDIT_FAILED: 'ANALYTICS.PLATFORM_REPORTS.EXPORT_AUDIT_FAILED',
  SERVICE_UNAVAILABLE: 'ANALYTICS.PLATFORM_REPORTS.SERVICE_UNAVAILABLE',
} as const;

export const SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_SAFE_MESSAGES = {
  FORBIDDEN: 'Insufficient permissions for platform analytics reports.',
  INVALID_PARAMS: 'Invalid platform analytics report parameters.',
  INVALID_DATE_RANGE: 'startDate must not be later than endDate.',
  INVALID_START_DATE: 'startDate must be a valid ISO-8601 timestamp.',
  INVALID_END_DATE: 'endDate must be a valid ISO-8601 timestamp.',
  DB_NOT_INITIALIZED: 'Database connection is not initialized for platform analytics.',
  REPO_NOT_INITIALIZED: 'Platform analytics repository is not initialized.',
  COUNTS_QUERY_FAILED: 'Failed to aggregate platform library lifecycle counts.',
  OVERVIEW_QUERY_FAILED: 'Failed to load platform analytics overview.',
  EXPORT_AUDIT_FAILED: 'Failed to record platform report export audit.',
} as const;
