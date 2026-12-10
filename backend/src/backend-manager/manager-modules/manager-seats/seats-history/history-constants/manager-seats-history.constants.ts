// RESPONSIBILITY: Constants, events, and error codes for manager seats allocation history.
// FLOW: ManagerSeatsHistoryQueryController | ManagerSeatsHistoryValidationException -> manager-seats-history.constants.ts

export const MANAGER_SEATS_HISTORY_RATE_TIER = 'MANAGER_SEATS_READ' as const;

export const MANAGER_SEATS_HISTORY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_SEATS_HISTORY_VALIDATION_FAILED',
    messageKey: 'MANAGER.SEATS_HISTORY.VALIDATION_FAILED',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_SEATS_HISTORY_DB_UNAVAILABLE',
    messageKey: 'MANAGER.SEATS_HISTORY.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_SEATS_HISTORY_TX_FAILED',
    messageKey: 'MANAGER.SEATS_HISTORY.TRANSACTION_FAILED',
  },
} as const;
