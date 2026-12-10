// RESPONSIBILITY: Constants, events, and error codes for manager branch expenses.
// FLOW: ManagerAccountingExpensesCommandController | ManagerAccountingExpensesQueryController | ManagerAccountingExpensesValidationException -> manager-accounting-expenses.constants.ts

export const MANAGER_EXPENSES_RATE_TIERS = {
  READ: 'MANAGER_ACCOUNTING_READ',
  WRITE: 'MANAGER_ACCOUNTING_WRITE',
} as const;

export const MANAGER_EXPENSES_EVENTS = {
  CREATED: 'manager.accounting.expenses.created',
  DELETED: 'manager.accounting.expenses.deleted',
} as const;

export const MANAGER_EXPENSES_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_EXPENSES_VALIDATION_FAILED',
    messageKey: 'MANAGER.EXPENSES.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_EXPENSES_NOT_FOUND',
    messageKey: 'MANAGER.EXPENSES.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_EXPENSES_DB_UNAVAILABLE',
    messageKey: 'MANAGER.EXPENSES.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_EXPENSES_TX_FAILED',
    messageKey: 'MANAGER.EXPENSES.TRANSACTION_FAILED',
  },
} as const;
