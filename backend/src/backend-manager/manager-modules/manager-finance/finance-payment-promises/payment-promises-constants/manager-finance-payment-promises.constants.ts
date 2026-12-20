// RESPONSIBILITY: Constants, live PG enums, registered event, limits, and error/message keys for payment promises.
// FLOW: controllers | services | repositories | exceptions -> manager-finance-payment-promises.constants.ts

export const MANAGER_PAYMENT_PROMISES_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
});

// Matches live PG public.manager_payment_promises_status_enum.
export const MANAGER_PAYMENT_PROMISE_STATUSES = ['PENDING', 'OVERDUE', 'FULFILLED', 'BROKEN'] as const;
export type ManagerPaymentPromiseLiveStatus = (typeof MANAGER_PAYMENT_PROMISE_STATUSES)[number];

export const MANAGER_PAYMENT_PROMISES_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  CANDIDATES_LIMIT_MAX: 100,
  EXPORT_MAX_ROWS: 1000,
  SEARCH_MAX: 100,
  NOTES_MAX: 255,
  MAX_AMOUNT_MINOR: 1000000000,
});

// Registered in src/core/event-registry.constants.ts:223. No registered payment-promise event exists yet.
export const MANAGER_PAYMENT_PROMISES_EVENTS = Object.freeze({
  PAYMENT_CREATED: 'FINANCE.PAYMENT.CREATED',
});

export const MANAGER_PAYMENT_PROMISES_MESSAGES = Object.freeze({
  PROMISES_LISTED: 'MANAGER.PTP.LISTED',
  MEMBERS_LISTED: 'MANAGER.PTP.MEMBERS_LISTED',
  PROMISES_EXPORTED: 'MANAGER.PTP.EXPORTED',
  PROMISE_CREATED: 'MANAGER.PTP.CREATED',
  PROMISE_UPDATED: 'MANAGER.PTP.UPDATED',
  PROMISE_FULFILLED: 'MANAGER.PTP.FULFILLED',
});

export const MANAGER_PAYMENT_PROMISES_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.PTP.VALIDATION_FAILED',
    messageKey: 'MANAGER.PTP.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.PTP.FORBIDDEN',
    messageKey: 'MANAGER.PTP.FORBIDDEN',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.PTP.CONFLICT',
    messageKey: 'MANAGER.PTP.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.PTP.NOT_FOUND',
    messageKey: 'MANAGER.PTP.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.PTP.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.PTP.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.PTP.TRANSACTION_FAILED',
    messageKey: 'MANAGER.PTP.TRANSACTION_FAILED',
  },
});
