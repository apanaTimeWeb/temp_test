// RESPONSIBILITY: Constants, enums, and structured error codes for daily cash settlements (Rule 5, Rule 64, Rule 95).
// FLOW: controllers | services | exceptions -> admin-accounting-daily-settlement.constants.ts

export const ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;
export const ADMIN_ACCOUNTING_SETTLEMENT_OUTBOX_SCHEMA_VERSION = 1 as const;

export const ADMIN_ACCOUNTING_SETTLEMENT_STATUSES = [
  'PENDING_APPROVAL',
  'APPROVED',
  'DISCREPANCY_FLAGGED',
] as const;

export const ADMIN_ACCOUNTING_SETTLEMENT_RESOLUTIONS = [
  'DEDUCT_SALARY',
  'CARRY_FORWARD',
  'IMMEDIATE_DEPOSIT',
  'WRITE_OFF',
] as const;

export const ADMIN_ACCOUNTING_SETTLEMENT_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_accounting_settlement.validationFailed',
    defaultMessage: 'Settlement request validation failed.',
  },
  BRANCH_NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.BRANCH_NOT_FOUND',
    messageKey: 'errors.admin_accounting_settlement.branchNotFound',
    defaultMessage: 'Authorized branch was not found for this library.',
  },
  ACTOR_REQUIRED: {
    error: 'UNAUTHORIZED',
    errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.ACTOR_REQUIRED',
    messageKey: 'errors.admin_accounting_settlement.actorRequired',
    defaultMessage: 'Verified actor identity is required for settlement verification.',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.NOT_FOUND',
    messageKey: 'errors.admin_accounting_settlement.notFound',
    defaultMessage: 'Daily settlement record not found.',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.CONFLICT',
    messageKey: 'errors.admin_accounting_settlement.conflict',
    defaultMessage: 'Daily settlement conflict or already approved.',
  },
  INVALID_DATE_RANGE: {
    error: 'VALIDATION_ERROR',
    errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.INVALID_DATE_RANGE',
    messageKey: 'errors.admin_accounting_settlement.invalidDateRange',
    defaultMessage: 'startDate must be on or before endDate.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.DATABASE_UNAVAILABLE',
    messageKey: 'errors.admin_accounting_settlement.databaseUnavailable',
    defaultMessage: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'ADMIN.ACCOUNTING_SETTLEMENT.TRANSACTION_FAILED',
    messageKey: 'errors.admin_accounting_settlement.transactionFailed',
    defaultMessage: 'Unable to complete settlement operation. Please try again.',
  },
} as const;

export const ADMIN_ACCOUNTING_SETTLEMENT_MESSAGES = {
  LISTED: 'messages.admin_accounting_settlement.listed',
  CREATED: 'messages.admin_accounting_settlement.created',
  RETRIEVED: 'messages.admin_accounting_settlement.retrieved',
  VERIFIED: 'messages.admin_accounting_settlement.verified',
  KPIS: 'messages.admin_accounting_settlement.kpis',
} as const;
