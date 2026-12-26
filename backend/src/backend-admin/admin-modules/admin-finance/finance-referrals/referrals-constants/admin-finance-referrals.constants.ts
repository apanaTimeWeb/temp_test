// RESPONSIBILITY: Constants, allowlists, Rule 50 events, messages, and error codes for finance referrals.
// FLOW: dto | controllers | exceptions | service | repositories -> admin-finance-referrals.constants.ts

export const ADMIN_FINANCE_REFERRALS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_REFERRALS_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_FINANCE_REFERRALS_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;

export const ADMIN_FINANCE_REFERRALS_DEFAULT_PAGE_LIMIT = 25 as const;

export const ADMIN_FINANCE_REFERRAL_VOUCHER_MODE_VALUES = ['FEE_ADJUSTMENT', 'CASH_UPI'] as const;

export const ADMIN_FINANCE_REFERRALS_FORMAT_VALUES = ['json', 'rag'] as const;

export const ADMIN_FINANCE_REFERRALS_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_FINANCE_REFERRALS_ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_FINANCE_REFERRALS_EVENT_SCHEMA_VERSION = 1 as const;

export const ADMIN_FINANCE_REFERRALS_EVENTS = {
  CREATED: 'FINANCE.REFERRAL.CREATED',
  DELETED: 'FINANCE.REFERRAL.DELETED',
  VOUCHER_ISSUED: 'FINANCE.REFERRAL.VOUCHER_ISSUED',
} as const;

export const ADMIN_FINANCE_REFERRALS_MESSAGES = {
  LISTED: 'ADMIN.FINANCE_REFERRALS_LISTED',
  CREATED: 'ADMIN.FINANCE_REFERRAL_CREATED',
  DELETED: 'ADMIN.FINANCE_REFERRAL_DELETED',
  VOUCHERS_LISTED: 'ADMIN.FINANCE_REFERRAL_VOUCHERS_LISTED',
  VOUCHER_ISSUED: 'ADMIN.FINANCE_VOUCHER_ISSUED',
} as const;

export const ADMIN_FINANCE_REFERRALS_ERRORS = {
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.FINANCE_REFERRALS.UNAUTHORIZED', messageKey: 'errors.admin_finance_referrals.unauthorized' },
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_finance_referrals.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.FINANCE_REFERRALS.NOT_FOUND', messageKey: 'errors.admin_finance_referrals.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.FINANCE_REFERRALS.CONFLICT', messageKey: 'errors.admin_finance_referrals.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.FINANCE_REFERRALS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_finance_referrals.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.FINANCE_REFERRALS.TRANSACTION_FAILED', messageKey: 'errors.admin_finance_referrals.transactionFailed' },
} as const;
