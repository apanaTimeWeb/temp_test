// RESPONSIBILITY: Constants, events, and error codes for manager dashboard overview.
// FLOW: ManagerDashboardOverviewQueryController | ManagerDashboardOverviewValidationException -> manager-dashboard-overview.constants.ts

export const MANAGER_DASHBOARD_OVERVIEW_RATE_TIER = 'MANAGER_DASHBOARD_READ' as const;

export const MANAGER_DASHBOARD_OVERVIEW_EVENTS = {
  LOADED: 'manager.dashboard.overview.loaded',
} as const;

export const MANAGER_DASHBOARD_OVERVIEW_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_DASH_OVERVIEW_VALIDATION_FAILED',
    messageKey: 'MANAGER.DASH_OVERVIEW.VALIDATION_FAILED',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_DASH_OVERVIEW_DB_UNAVAILABLE',
    messageKey: 'MANAGER.DASH_OVERVIEW.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_DASH_OVERVIEW_TX_FAILED',
    messageKey: 'MANAGER.DASH_OVERVIEW.TRANSACTION_FAILED',
  },
} as const;
