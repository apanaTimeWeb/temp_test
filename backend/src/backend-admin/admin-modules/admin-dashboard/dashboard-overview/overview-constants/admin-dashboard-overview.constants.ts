// RESPONSIBILITY: Constants, events, and error codes for dashboard overview.
// FLOW: AdminDashboardOverviewQueryController | AdminDashboardOverviewValidationException -> admin-dashboard-overview.constants.ts

export const ADMIN_DASHBOARD_OVERVIEW_RATE_TIER = 'ADMIN_DASHBOARD_READ' as const;

export const ADMIN_DASHBOARD_OVERVIEW_EVENTS = {
  VIEWED: 'admin.dashboard.overview.viewed',
} as const;

export const ADMIN_DASHBOARD_OVERVIEW_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_DASH_OVERVIEW_VALIDATION_FAILED', messageKey: 'ADMIN.DASH_OVERVIEW.VALIDATION_FAILED' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_DASH_OVERVIEW_DB_UNAVAILABLE', messageKey: 'ADMIN.DASH_OVERVIEW.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_DASH_OVERVIEW_TX_FAILED', messageKey: 'ADMIN.DASH_OVERVIEW.TRANSACTION_FAILED' },
} as const;
