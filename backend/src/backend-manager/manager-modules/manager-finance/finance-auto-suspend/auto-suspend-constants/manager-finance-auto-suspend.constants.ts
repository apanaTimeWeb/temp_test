// RESPONSIBILITY: Constants, events, and error codes for manager finance auto-suspend.
// FLOW: ManagerFinanceAutoSuspendCommandController | ManagerFinanceAutoSuspendQueryController | ManagerFinanceAutoSuspendValidationException -> manager-finance-auto-suspend.constants.ts

export const MANAGER_AUTO_SUSPEND_RATE_TIERS = {
  READ: 'MANAGER_FINANCE_READ',
  WRITE: 'MANAGER_FINANCE_WRITE',
} as const;

export const MANAGER_AUTO_SUSPEND_EVENTS = {
  SUSPENDED: 'manager.finance.auto_suspend.suspended',
  REINSTATED: 'manager.finance.auto_suspend.reinstated',
} as const;

export const MANAGER_AUTO_SUSPEND_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_AUTO_SUSPEND_VALIDATION_FAILED',
    messageKey: 'MANAGER.AUTO_SUSPEND.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_AUTO_SUSPEND_NOT_FOUND',
    messageKey: 'MANAGER.AUTO_SUSPEND.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_AUTO_SUSPEND_DB_UNAVAILABLE',
    messageKey: 'MANAGER.AUTO_SUSPEND.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_AUTO_SUSPEND_TX_FAILED',
    messageKey: 'MANAGER.AUTO_SUSPEND.TRANSACTION_FAILED',
  },
} as const;
