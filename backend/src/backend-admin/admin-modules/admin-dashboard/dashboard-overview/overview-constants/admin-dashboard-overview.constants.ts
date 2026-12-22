// RESPONSIBILITY: Constants, range/format allowlists, Rule 50 events, messages, and error codes for dashboard overview.
// FLOW: dto | controllers | exceptions | service | repositories -> admin-dashboard-overview.constants.ts

export const ADMIN_DASHBOARD_OVERVIEW_RATE_TIER = 'ADMIN_DASHBOARD_READ' as const;

export const ADMIN_DASHBOARD_RANGE_VALUES = [
  'today',
  'this_week',
  'this_month',
  'thisMonth',
  'last3Months',
  'thisYear',
  'custom',
] as const;

export const ADMIN_DASHBOARD_FORMAT_VALUES = ['json', 'rag'] as const;

export const ADMIN_DASHBOARD_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_DASHBOARD_ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_DASHBOARD_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;

export const ADMIN_DASHBOARD_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_DASHBOARD_OVERVIEW_EVENTS = {
  VIEWED: 'DASHBOARD.OVERVIEW.VIEWED',
} as const;

export const ADMIN_DASHBOARD_OVERVIEW_MESSAGES = {
  OVERVIEW_RETRIEVED: 'ADMIN.DASHBOARD_OVERVIEW_RETRIEVED',
  BRANCH_SUMMARY_RETRIEVED: 'ADMIN.DASHBOARD_BRANCH_SUMMARY_RETRIEVED',
} as const;

export const ADMIN_DASHBOARD_OVERVIEW_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_DASH_OVERVIEW_VALIDATION_FAILED', messageKey: 'ADMIN.DASH_OVERVIEW.VALIDATION_FAILED' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_DASH_OVERVIEW_DB_UNAVAILABLE', messageKey: 'ADMIN.DASH_OVERVIEW.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_DASH_OVERVIEW_TX_FAILED', messageKey: 'ADMIN.DASH_OVERVIEW.TRANSACTION_FAILED' },
} as const;
