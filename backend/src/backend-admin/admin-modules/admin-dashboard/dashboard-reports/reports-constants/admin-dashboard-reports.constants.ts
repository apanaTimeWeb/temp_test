// RESPONSIBILITY: Constants, range/format allowlists, Rule 50 events, messages, and error codes for dashboard reports.
// FLOW: dto | controllers | exceptions | service | repositories -> admin-dashboard-reports.constants.ts

export const ADMIN_DASHBOARD_REPORTS_RATE_TIER = 'ADMIN_DASHBOARD_READ' as const;

export const ADMIN_DASHBOARD_REPORT_RANGES = ['thisMonth', 'last3Months', 'thisYear'] as const;

export const ADMIN_DASHBOARD_REPORTS_FORMAT_VALUES = ['json', 'rag'] as const;

export const ADMIN_DASHBOARD_REPORTS_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_DASHBOARD_REPORTS_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;

export const ADMIN_DASHBOARD_REPORTS_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_DASHBOARD_REPORTS_EVENTS = {
  GENERATED: 'DASHBOARD.REPORTS.GENERATED',
} as const;

export const ADMIN_DASHBOARD_REPORTS_MESSAGES = {
  GENERATED: 'ADMIN.DASHBOARD_REPORTS_GENERATED',
} as const;

export const ADMIN_DASHBOARD_REPORTS_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_DASH_REPORTS_VALIDATION_FAILED', messageKey: 'ADMIN.DASH_REPORTS.VALIDATION_FAILED' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_DASH_REPORTS_DB_UNAVAILABLE', messageKey: 'ADMIN.DASH_REPORTS.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_DASH_REPORTS_TX_FAILED', messageKey: 'ADMIN.DASH_REPORTS.TRANSACTION_FAILED' },
} as const;
