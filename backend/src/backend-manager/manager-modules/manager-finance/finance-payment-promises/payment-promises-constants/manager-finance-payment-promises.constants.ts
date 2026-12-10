// RESPONSIBILITY: Constants, events, and error codes for manager payment promises.
// FLOW: ManagerFinancePaymentPromisesCommandController | ManagerFinancePaymentPromisesQueryController | ManagerFinancePaymentPromisesValidationException -> manager-finance-payment-promises.constants.ts

export const MANAGER_PAYMENT_PROMISES_RATE_TIERS = {
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
} as const;

export const MANAGER_PAYMENT_PROMISES_EVENTS = {
  CREATED: 'manager.finance.payment_promises.created',
  UPDATED: 'manager.finance.payment_promises.updated',
  MARKED_PAID: 'manager.finance.payment_promises.marked_paid',
} as const;

export const MANAGER_PAYMENT_PROMISES_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_PTP_VALIDATION_FAILED',
    messageKey: 'MANAGER.PTP.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_PTP_NOT_FOUND',
    messageKey: 'MANAGER.PTP.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_PTP_DB_UNAVAILABLE',
    messageKey: 'MANAGER.PTP.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_PTP_TX_FAILED',
    messageKey: 'MANAGER.PTP.TRANSACTION_FAILED',
  },
} as const;
