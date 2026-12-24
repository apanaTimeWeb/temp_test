// RESPONSIBILITY: Centralized constants, permissions, enums, event names, limits, and sort allowlist for analytics-billing-reports (Rule 5, Rule 50, Rule 64, Rule 92, Rule 95).
// FLOW: analytics-billing-reports controllers/services/dto/mappers/repositories -> superadmin-analytics-billing-reports-constants.ts

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_ROUTE_PREFIX =
  'superadmin/analytics/billing-reports' as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_PERMISSIONS = {
  VIEW: 'superadmin.analytics.view',
  EXPORT: 'superadmin.analytics.view',
} as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_EVENTS = {
  EXPORTED: 'ANALYTICS.BILLING_REPORT.EXPORTED',
} as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_EXPORT_FORMATS = ['CSV', 'JSON'] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_FRONTEND_EXPORT_FORMATS = [
  'excel',
  'pdf',
  'csv',
  'print',
  'download',
  'json',
] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES = [
  'PAID',
  'PENDING',
  'FAILED',
  'REFUNDED',
  'OVERDUE',
] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUS_FILTERS = [
  'ALL',
  ...SUPERADMIN_ANALYTICS_BILLING_REPORTS_PAYMENT_STATUSES,
] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIBRARY_STATUSES = [
  'ALL',
  'DRAFT',
  'ACTIVE',
  'TRIAL',
  'MAINTENANCE',
  'SUSPENDED',
] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_DATE_RANGES = [
  'today',
  'last_7_days',
  'last_30_days',
  'last_90_days',
  'this_year',
  'all_time',
] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_FIELDS = [
  'invoiceDate',
  'amountMinor',
  'paymentStatus',
  'invoiceNumber',
  'libraryName',
  'createdAt',
] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_ORDERS = ['asc', 'desc'] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_OUTPUT_FORMATS = ['json', 'rag'] as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_LIMITS = {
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

export const BILLING_INVOICE_DATE_SQL_EXPR =
  "(CASE WHEN NULLIF(BTRIM(i.invoice_date), '') ~ '^\\d{4}-\\d{2}-\\d{2}' THEN (SUBSTRING(BTRIM(i.invoice_date) FROM 1 FOR 10) || 'T00:00:00Z')::timestamptz ELSE i.updated_at END)";

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_SORT_COLUMN_MAP: Readonly<Record<string, string>> = {
  invoiceDate: BILLING_INVOICE_DATE_SQL_EXPR,
  createdAt: 'i.updated_at',
  amountMinor: 'ROUND(COALESCE(i.amount, 0) * 100)::bigint',
  paymentStatus: "UPPER(COALESCE(i.status, 'PENDING'))",
  invoiceNumber: "COALESCE(i.invoice_number, '')",
  libraryName: "COALESCE(l.name, i.tenant, '')",
};

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS = {
  FORBIDDEN: 'ANALYTICS.BILLING_REPORTS.FORBIDDEN',
  VALIDATION_FAILED: 'ANALYTICS.BILLING_REPORTS.VALIDATION_FAILED',
  QUERY_FAILED: 'ANALYTICS.BILLING_REPORTS.QUERY_FAILED',
  EXPORT_AUDIT_FAILED: 'ANALYTICS.BILLING_REPORTS.EXPORT_AUDIT_FAILED',
  SERVICE_UNAVAILABLE: 'ANALYTICS.BILLING_REPORTS.SERVICE_UNAVAILABLE',
} as const;

export const SUPERADMIN_ANALYTICS_BILLING_REPORTS_SAFE_MESSAGES = {
  FORBIDDEN: 'Insufficient permissions for billing analytics reports.',
  INVALID_PARAMS: 'Invalid billing analytics report parameters.',
  INVALID_DATE_RANGE: 'startDate must not be later than endDate.',
  INVALID_START_DATE: 'startDate must be a valid ISO-8601 timestamp.',
  INVALID_END_DATE: 'endDate must be a valid ISO-8601 timestamp.',
  DB_NOT_INITIALIZED: 'Database connection is not initialized for billing analytics.',
  REPO_NOT_INITIALIZED: 'Billing analytics repository is not initialized.',
  TOTALS_QUERY_FAILED: 'Failed to aggregate billing invoice totals.',
  OVERVIEW_QUERY_FAILED: 'Failed to load billing analytics overview.',
  EXPORT_AUDIT_FAILED: 'Failed to record billing report export audit.',
} as const;
