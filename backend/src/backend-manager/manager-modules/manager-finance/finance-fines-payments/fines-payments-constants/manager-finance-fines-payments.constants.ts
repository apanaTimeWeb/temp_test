// RESPONSIBILITY: Constants, events, and error codes for manager fines and payments.
// FLOW: ManagerFinanceFinesPaymentsCommandController | ManagerFinanceFinesPaymentsQueryController | ManagerFinanceFinesPaymentsValidationException -> manager-finance-fines-payments.constants.ts

export const MANAGER_FINES_PAYMENTS_RATE_TIERS = {
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
} as const;

export const MANAGER_FINES_PAYMENTS_EVENTS = {
  WAIVED: 'manager.finance.fines.waived',
  COLLECTED: 'manager.finance.fines.collected',
} as const;

export const MANAGER_FINES_PAYMENTS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_FINES_VALIDATION_FAILED',
    messageKey: 'MANAGER.FINES.VALIDATION_FAILED',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER_FINES_CONFLICT',
    messageKey: 'MANAGER.FINES.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_FINES_NOT_FOUND',
    messageKey: 'MANAGER.FINES.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_FINES_DB_UNAVAILABLE',
    messageKey: 'MANAGER.FINES.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_FINES_TX_FAILED',
    messageKey: 'MANAGER.FINES.TRANSACTION_FAILED',
  },
} as const;
