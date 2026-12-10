// RESPONSIBILITY: Constants and error codes for security deposits.
// FLOW: AdminFinanceDepositsValidationException | AdminFinanceSecurityDepositsCommandController | AdminFinanceSecurityDepositsQueryController -> admin-finance-security-deposits.constants.ts

export const ADMIN_FINANCE_SECURITY_DEPOSITS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_finance_deposits.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.FINANCE_DEPOSITS.NOT_FOUND', messageKey: 'errors.admin_finance_deposits.notFound' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.FINANCE_DEPOSITS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_finance_deposits.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.FINANCE_DEPOSITS.TRANSACTION_FAILED', messageKey: 'errors.admin_finance_deposits.transactionFailed' },
} as const;
