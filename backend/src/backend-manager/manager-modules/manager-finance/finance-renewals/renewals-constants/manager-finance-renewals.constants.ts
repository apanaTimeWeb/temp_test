// RESPONSIBILITY: Constants, events, and error codes for manager membership renewals.
// FLOW: ManagerFinanceRenewalsCommandController | ManagerFinanceRenewalsQueryController | ManagerFinanceRenewalsValidationException -> manager-finance-renewals.constants.ts

export const MANAGER_RENEWALS_RATE_TIERS = {
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
} as const;

export const MANAGER_RENEWALS_EVENTS = {
  RENEWED: 'manager.finance.renewals.renewed',
  REMINDER_SENT: 'manager.finance.renewals.reminder_sent',
} as const;

export const MANAGER_RENEWALS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_RENEWALS_VALIDATION_FAILED',
    messageKey: 'MANAGER.RENEWALS.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_RENEWALS_NOT_FOUND',
    messageKey: 'MANAGER.RENEWALS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_RENEWALS_DB_UNAVAILABLE',
    messageKey: 'MANAGER.RENEWALS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_RENEWALS_TX_FAILED',
    messageKey: 'MANAGER.RENEWALS.TRANSACTION_FAILED',
  },
} as const;
