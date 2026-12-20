// RESPONSIBILITY: Constants, allowlists, events, messages, and error codes for finance refunds.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-finance-refunds.constants.ts

export const ADMIN_FINANCE_REFUNDS_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_FINANCE_REFUNDS_DEFAULT_CURRENCY = 'INR' as const;

export const ADMIN_FINANCE_REFUNDS_EVENT_SCHEMA_VERSION = 1 as const;

export const ADMIN_FINANCE_REFUND_STATUSES = [
  'PENDING',
  'REQUESTED',
  'APPROVED',
  'PROCESSED',
  'DISBURSED',
  'REJECTED',
] as const;

export const ADMIN_FINANCE_REFUND_FINAL_STATUSES = [
  'PROCESSED',
  'DISBURSED',
  'REJECTED',
] as const;

export const ADMIN_FINANCE_REFUND_FORMATS = ['json', 'rag'] as const;

export const REFUND_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const REFUND_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_FINANCE_REFUNDS_EVENTS = {
  CREATED: 'FINANCE.REFUND.CREATED',
  STATUS_UPDATED: 'FINANCE.REFUND.STATUS_UPDATED',
} as const;

export const ADMIN_FINANCE_REFUNDS_MESSAGES = {
  LISTED: 'ADMIN.FINANCE_REFUNDS_LISTED',
  CREATED: 'ADMIN.FINANCE_REFUND_CREATED',
  UPDATED: 'ADMIN.FINANCE_REFUND_UPDATED',
} as const;

export const ADMIN_FINANCE_REFUNDS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_finance_refunds.validationFailed',
  },
  UNAUTHORIZED: {
    error: 'UNAUTHORIZED',
    errorCode: 'ADMIN.FINANCE_REFUNDS.UNAUTHORIZED',
    messageKey: 'errors.admin_finance_refunds.unauthorized',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.FINANCE_REFUNDS.NOT_FOUND',
    messageKey: 'errors.admin_finance_refunds.notFound',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ADMIN.FINANCE_REFUNDS.CONFLICT',
    messageKey: 'errors.admin_finance_refunds.conflict',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN.FINANCE_REFUNDS.DATABASE_UNAVAILABLE',
    messageKey: 'errors.admin_finance_refunds.databaseUnavailable',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'ADMIN.FINANCE_REFUNDS.TRANSACTION_FAILED',
    messageKey: 'errors.admin_finance_refunds.transactionFailed',
  },
} as const;
