// RESPONSIBILITY: Constants and error codes for manager seat gap revenue report.
// FLOW: ManagerAccountingSeatGapReportQueryController | ManagerAccountingSeatGapValidationException -> manager-accounting-seat-gap-report.constants.ts

export const MANAGER_SEAT_GAP_RATE_TIER = 'MANAGER_ACCOUNTING_READ' as const;
export const MANAGER_SEAT_GAP_WRITE_TIER = 'MANAGER_ACCOUNTING_WRITE' as const;

export const MANAGER_SEAT_GAP_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_SEAT_GAP_VALIDATION_FAILED',
    messageKey: 'MANAGER.SEAT_GAP.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_SEAT_GAP_NOT_FOUND',
    messageKey: 'MANAGER.SEAT_GAP.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_SEAT_GAP_DB_UNAVAILABLE',
    messageKey: 'MANAGER.SEAT_GAP.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_SEAT_GAP_TX_FAILED',
    messageKey: 'MANAGER.SEAT_GAP.TRANSACTION_FAILED',
  },
} as const;
