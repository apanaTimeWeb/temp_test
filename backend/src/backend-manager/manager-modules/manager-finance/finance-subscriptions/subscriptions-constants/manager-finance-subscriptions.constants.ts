// RESPONSIBILITY: Constants, events, and error codes for manager member subscriptions.
// FLOW: ManagerFinanceSubscriptionsCommandController | ManagerFinanceSubscriptionsQueryController | ManagerFinanceSubscriptionsValidationException -> manager-finance-subscriptions.constants.ts

export const MANAGER_SUBSCRIPTIONS_RATE_TIERS = {
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
} as const;

export const MANAGER_SUBSCRIPTIONS_EVENTS = {
  CANCELLED: 'manager.finance.subscriptions.cancelled',
} as const;

export const MANAGER_SUBSCRIPTIONS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_SUBSCRIPTIONS_VALIDATION_FAILED',
    messageKey: 'MANAGER.SUBSCRIPTIONS.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_SUBSCRIPTIONS_NOT_FOUND',
    messageKey: 'MANAGER.SUBSCRIPTIONS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_SUBSCRIPTIONS_DB_UNAVAILABLE',
    messageKey: 'MANAGER.SUBSCRIPTIONS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_SUBSCRIPTIONS_TX_FAILED',
    messageKey: 'MANAGER.SUBSCRIPTIONS.TRANSACTION_FAILED',
  },
} as const;
