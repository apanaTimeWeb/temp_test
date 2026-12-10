// RESPONSIBILITY: Constants, events, and error codes for dashboard reports.
// FLOW: AdminDashboardReportsQueryController | AdminDashboardReportsService | AdminDashboardReportsValidationException -> admin-dashboard-reports.constants.ts

export const ADMIN_DASHBOARD_REPORTS_RATE_TIER = 'ADMIN_DASHBOARD_READ' as const;

export const ADMIN_DASHBOARD_REPORT_RANGES = ['thisMonth', 'last3Months', 'thisYear'] as const;

export const ADMIN_DASHBOARD_REPORTS_EVENTS = {
  GENERATED: 'admin.dashboard.reports.generated',
} as const;

export const ADMIN_DASHBOARD_REPORTS_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_DASH_REPORTS_VALIDATION_FAILED', messageKey: 'ADMIN.DASH_REPORTS.VALIDATION_FAILED' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_DASH_REPORTS_DB_UNAVAILABLE', messageKey: 'ADMIN.DASH_REPORTS.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_DASH_REPORTS_TX_FAILED', messageKey: 'ADMIN.DASH_REPORTS.TRANSACTION_FAILED' },
} as const;
