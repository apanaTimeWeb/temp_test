// RESPONSIBILITY: Constants and error codes for finance payments.
// FLOW: AdminFinancePaymentsCommandController | AdminFinancePaymentsQueryController | AdminFinancePaymentsValidationException -> admin-finance-payments.constants.ts

export const ADMIN_FINANCE_PAYMENTS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_PAYMENTS_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_finance_payments.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.FINANCE_PAYMENTS.NOT_FOUND', messageKey: 'errors.admin_finance_payments.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.FINANCE_PAYMENTS.CONFLICT', messageKey: 'errors.admin_finance_payments.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.FINANCE_PAYMENTS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_finance_payments.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.FINANCE_PAYMENTS.TRANSACTION_FAILED', messageKey: 'errors.admin_finance_payments.transactionFailed' },
} as const;
