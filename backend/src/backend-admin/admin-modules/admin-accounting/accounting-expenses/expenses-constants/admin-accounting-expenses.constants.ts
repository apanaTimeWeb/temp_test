// RESPONSIBILITY: Constants and error codes for accounting expenses.
// FLOW: AdminAccountingExpensesCommandController | AdminAccountingExpensesQueryController | AdminAccountingExpensesValidationException -> admin-accounting-expenses.constants.ts

export const ADMIN_ACCOUNTING_EXPENSES_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_ACCOUNTING_EXPENSES_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_accounting_expenses.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.ACCOUNTING_EXPENSES.NOT_FOUND', messageKey: 'errors.admin_accounting_expenses.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.ACCOUNTING_EXPENSES.CONFLICT', messageKey: 'errors.admin_accounting_expenses.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.ACCOUNTING_EXPENSES.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_accounting_expenses.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.ACCOUNTING_EXPENSES.TRANSACTION_FAILED', messageKey: 'errors.admin_accounting_expenses.transactionFailed' },
} as const;
