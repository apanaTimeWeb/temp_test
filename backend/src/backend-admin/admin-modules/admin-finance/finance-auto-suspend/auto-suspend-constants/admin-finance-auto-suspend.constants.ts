// RESPONSIBILITY: Constants and error codes for finance auto-suspend.
// FLOW: AdminFinanceAutoSuspendCommandController | AdminFinanceAutoSuspendQueryController | AdminFinanceAutoSuspendValidationException -> admin-finance-auto-suspend.constants.ts

export const ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_AUTO_SUSPEND_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_finance_auto_suspend.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.FINANCE_AUTO_SUSPEND.NOT_FOUND', messageKey: 'errors.admin_finance_auto_suspend.notFound' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.FINANCE_AUTO_SUSPEND.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_finance_auto_suspend.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.FINANCE_AUTO_SUSPEND.TRANSACTION_FAILED', messageKey: 'errors.admin_finance_auto_suspend.transactionFailed' },
} as const;
