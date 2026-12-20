// RESPONSIBILITY: Constants, time ranges, limits, and error/message keys for manager dashboard overview.
// FLOW: controllers | services | repositories | exceptions -> manager-dashboard-overview.constants.ts

export const MANAGER_DASHBOARD_OVERVIEW_RATE_TIER = 'MANAGER_DASHBOARD_READ' as const;

export const MANAGER_DASHBOARD_OVERVIEW_TIME_RANGES = [
  'today',
  'this_week',
  'week',
  'this_month',
  'month',
  'custom',
] as const;
export type ManagerDashboardOverviewTimeRange = (typeof MANAGER_DASHBOARD_OVERVIEW_TIME_RANGES)[number];

export const MANAGER_DASHBOARD_OVERVIEW_LIMITS = Object.freeze({
  SEAT_MAP_LIMIT: 100,
  RECENT_LIST_LIMIT: 5,
  BIRTHDAYS_LIMIT: 12,
  DROPOUT_ABSENT_DAYS_THRESHOLD: 3,
  RENEWAL_WINDOW_DAYS: 7,
  EXPIRING_SEAT_WINDOW_DAYS: 3,
});

export const MANAGER_DASHBOARD_OVERVIEW_EVENTS = Object.freeze({
  VIEWED: 'DASHBOARD.OVERVIEW.VIEWED',
});

export const MANAGER_DASHBOARD_OVERVIEW_MESSAGES = Object.freeze({
  LOADED: 'MANAGER.DASH_OVERVIEW.LOADED',
});

export const MANAGER_DASHBOARD_OVERVIEW_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.DASH_OVERVIEW.VALIDATION_FAILED',
    messageKey: 'MANAGER.DASH_OVERVIEW.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.DASH_OVERVIEW.FORBIDDEN',
    messageKey: 'MANAGER.DASH_OVERVIEW.FORBIDDEN',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.DASH_OVERVIEW.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.DASH_OVERVIEW.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.DASH_OVERVIEW.TRANSACTION_FAILED',
    messageKey: 'MANAGER.DASH_OVERVIEW.TRANSACTION_FAILED',
  },
});
