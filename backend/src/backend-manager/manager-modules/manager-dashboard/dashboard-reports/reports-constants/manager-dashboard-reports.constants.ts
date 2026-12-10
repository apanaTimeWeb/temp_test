// RESPONSIBILITY: Constants, events, and error codes for manager dashboard reports.
// FLOW: ManagerDashboardReportsQueryController | ManagerDashboardReportsQueryDto | ManagerDashboardReportsService | ManagerDashboardReportsValidationException -> manager-dashboard-reports.constants.ts

export const MANAGER_DASHBOARD_REPORTS_RATE_TIER = 'MANAGER_DASHBOARD_READ' as const;

export const MANAGER_DASHBOARD_REPORT_RANGES = ['This Week', 'This Month', 'Last 30 Days'] as const;

export const MANAGER_DASHBOARD_REPORTS_EVENTS = {
  GENERATED: 'manager.dashboard.reports.generated',
} as const;

export const MANAGER_DASHBOARD_REPORTS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_DASH_REPORTS_VALIDATION_FAILED',
    messageKey: 'MANAGER.DASH_REPORTS.VALIDATION_FAILED',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_DASH_REPORTS_DB_UNAVAILABLE',
    messageKey: 'MANAGER.DASH_REPORTS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_DASH_REPORTS_TX_FAILED',
    messageKey: 'MANAGER.DASH_REPORTS.TRANSACTION_FAILED',
  },
} as const;
