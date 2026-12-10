// RESPONSIBILITY: Constants and error codes for manager monthly attendance history.
// FLOW: ManagerAttendanceMonthlyHistoryQueryController | ManagerAttendanceMonthlyHistoryValidationException -> manager-attendance-monthly-history.constants.ts

export const MANAGER_MONTHLY_HISTORY_RATE_TIER = 'MANAGER_ATTENDANCE_READ' as const;

export const MANAGER_MONTHLY_HISTORY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_MONTHLY_HISTORY_VALIDATION_FAILED',
    messageKey: 'MANAGER.MONTHLY_HISTORY.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_MONTHLY_HISTORY_NOT_FOUND',
    messageKey: 'MANAGER.MONTHLY_HISTORY.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_MONTHLY_HISTORY_DB_UNAVAILABLE',
    messageKey: 'MANAGER.MONTHLY_HISTORY.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_MONTHLY_HISTORY_TX_FAILED',
    messageKey: 'MANAGER.MONTHLY_HISTORY.TRANSACTION_FAILED',
  },
} as const;
