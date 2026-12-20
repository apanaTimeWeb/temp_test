// RESPONSIBILITY: Constants, statuses, limits, and dotted Rule 64 keys for seats history.
// FLOW: controller | service | repository | exceptions -> manager-seats-history.constants.ts

export const MANAGER_SEATS_HISTORY_RATE_TIER = 'MANAGER_SEATS_READ' as const;

export const MANAGER_SEATS_HISTORY_STATUSES = [
  'ACTIVE',
  'COMPLETED',
  'RELEASED',
] as const;
export type ManagerSeatHistoryStatusValue = (typeof MANAGER_SEATS_HISTORY_STATUSES)[number];

export const MANAGER_SEATS_HISTORY_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  SEARCH_MAX: 80,
  REASON_MAX: 120,
});

export const MANAGER_SEATS_HISTORY_MESSAGES = Object.freeze({
  LISTED: 'MANAGER.SEATS_HISTORY.LISTED',
});

export const MANAGER_SEATS_HISTORY_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.SEATS_HISTORY.VALIDATION_FAILED',
    messageKey: 'MANAGER.SEATS_HISTORY.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.SEATS_HISTORY.FORBIDDEN',
    messageKey: 'MANAGER.SEATS_HISTORY.FORBIDDEN',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.SEATS_HISTORY.NOT_FOUND',
    messageKey: 'MANAGER.SEATS_HISTORY.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.SEATS_HISTORY.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.SEATS_HISTORY.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.SEATS_HISTORY.TRANSACTION_FAILED',
    messageKey: 'MANAGER.SEATS_HISTORY.TRANSACTION_FAILED',
  },
});
