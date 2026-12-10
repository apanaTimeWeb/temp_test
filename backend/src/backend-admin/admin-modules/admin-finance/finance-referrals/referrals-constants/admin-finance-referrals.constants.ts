// RESPONSIBILITY: Constants and error codes for finance referrals.
// FLOW: AdminFinanceReferralsCommandController | AdminFinanceReferralsQueryController | AdminFinanceReferralsValidationException -> admin-finance-referrals.constants.ts

export const ADMIN_FINANCE_REFERRALS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_REFERRALS_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_finance_referrals.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.FINANCE_REFERRALS.NOT_FOUND', messageKey: 'errors.admin_finance_referrals.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.FINANCE_REFERRALS.CONFLICT', messageKey: 'errors.admin_finance_referrals.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.FINANCE_REFERRALS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_finance_referrals.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.FINANCE_REFERRALS.TRANSACTION_FAILED', messageKey: 'errors.admin_finance_referrals.transactionFailed' },
} as const;
