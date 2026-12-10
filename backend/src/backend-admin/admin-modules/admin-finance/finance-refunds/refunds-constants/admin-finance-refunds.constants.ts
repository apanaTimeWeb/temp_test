// RESPONSIBILITY: Constants and error codes for finance refunds.
// FLOW: AdminFinanceRefundsCommandController | AdminFinanceRefundsQueryController | AdminFinanceRefundsValidationException -> admin-finance-refunds.constants.ts

export const ADMIN_FINANCE_REFUNDS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_REFUNDS_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_finance_refunds.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.FINANCE_REFUNDS.NOT_FOUND', messageKey: 'errors.admin_finance_refunds.notFound' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.FINANCE_REFUNDS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_finance_refunds.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.FINANCE_REFUNDS.TRANSACTION_FAILED', messageKey: 'errors.admin_finance_refunds.transactionFailed' },
} as const;
