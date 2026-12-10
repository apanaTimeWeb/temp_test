// RESPONSIBILITY: Constants, events, and error codes for manager security deposits.
// FLOW: ManagerFinanceSecurityDepositsCommandController | ManagerFinanceSecurityDepositsQueryController | ManagerFinanceSecurityDepositsValidationException -> manager-finance-security-deposits.constants.ts

export const MANAGER_SECURITY_DEPOSITS_RATE_TIERS = {
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
} as const;

export const MANAGER_SECURITY_DEPOSITS_EVENTS = {
  REFUNDED: 'manager.finance.security_deposits.refunded',
  DEDUCTED: 'manager.finance.security_deposits.deducted',
} as const;

export const MANAGER_SECURITY_DEPOSITS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_DEPOSITS_VALIDATION_FAILED',
    messageKey: 'MANAGER.DEPOSITS.VALIDATION_FAILED',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER_DEPOSITS_CONFLICT',
    messageKey: 'MANAGER.DEPOSITS.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_DEPOSITS_NOT_FOUND',
    messageKey: 'MANAGER.DEPOSITS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_DEPOSITS_DB_UNAVAILABLE',
    messageKey: 'MANAGER.DEPOSITS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_DEPOSITS_TX_FAILED',
    messageKey: 'MANAGER.DEPOSITS.TRANSACTION_FAILED',
  },
} as const;
