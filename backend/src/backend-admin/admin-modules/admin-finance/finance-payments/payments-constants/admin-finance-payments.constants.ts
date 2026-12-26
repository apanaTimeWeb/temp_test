// RESPONSIBILITY: Constants, payment allowlists, Rule 50 events, messages, and error codes for finance payments.
// FLOW: dto | controllers | exceptions | service | repositories -> admin-finance-payments.constants.ts

export const ADMIN_FINANCE_PAYMENTS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_PAYMENTS_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_FINANCE_PAYMENT_MODE_VALUES = ['CASH', 'UPI', 'CARD', 'BANK'] as const;

export const ADMIN_FINANCE_PAYMENT_STATUS_VALUES = ['PAID', 'COMPLETED', 'PENDING', 'REVERSED', 'REFUNDED', 'VOIDED'] as const;

export const ADMIN_FINANCE_PAYMENTS_FORMAT_VALUES = ['json', 'rag'] as const;

export const ADMIN_FINANCE_PAYMENTS_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_FINANCE_PAYMENTS_ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_FINANCE_PAYMENTS_EVENT_SCHEMA_VERSION = 1 as const;

export const ADMIN_FINANCE_PAYMENTS_EVENTS = {
  CREATED: 'FINANCE.PAYMENT.CREATED',
  REVERSED: 'FINANCE.PAYMENT.REVERSED',
} as const;

export const ADMIN_FINANCE_PAYMENTS_MESSAGES = {
  LISTED: 'ADMIN.FINANCE_PAYMENTS_LISTED',
  CREATED: 'ADMIN.FINANCE_PAYMENT_CREATED',
  REVERSED: 'ADMIN.FINANCE_PAYMENT_REVERSED',
  FINES_WAIVERS_LISTED: 'ADMIN.FINANCE_FINES_WAIVERS_LISTED',
} as const;

export const ADMIN_FINANCE_PAYMENTS_ERRORS = {
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.FINANCE_PAYMENTS.UNAUTHORIZED', messageKey: 'errors.admin_finance_payments.unauthorized' },
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_finance_payments.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.FINANCE_PAYMENTS.NOT_FOUND', messageKey: 'errors.admin_finance_payments.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.FINANCE_PAYMENTS.CONFLICT', messageKey: 'errors.admin_finance_payments.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.FINANCE_PAYMENTS.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_finance_payments.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.FINANCE_PAYMENTS.TRANSACTION_FAILED', messageKey: 'errors.admin_finance_payments.transactionFailed' },
} as const;
