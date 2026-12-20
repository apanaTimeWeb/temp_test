// RESPONSIBILITY: Constants, rate-tier, message keys, and error codes for admin shifts management.
// FLOW: controllers | service | exceptions -> admin-shifts-management.constants.ts

export const ADMIN_SHIFTS_MANAGEMENT_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_SHIFTS_MANAGEMENT_OUTBOX_SCHEMA_VERSION = 1 as const;
export const ADMIN_SHIFTS_MANAGEMENT_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_SHIFTS_MANAGEMENT_MESSAGES = {
  LISTED: 'ADMIN.SHIFTS_LISTED',
  CREATED: 'ADMIN.SHIFT_CREATED',
  UPDATED: 'ADMIN.SHIFT_UPDATED',
  DELETED: 'ADMIN.SHIFT_DELETED',
} as const;

export const ADMIN_SHIFTS_MANAGEMENT_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_shifts_management.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'AUTH.ACTOR.MISSING', messageKey: 'errors.admin_shifts_management.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SHIFTS_MANAGEMENT.NOT_FOUND', messageKey: 'errors.admin_shifts_management.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SHIFTS_MANAGEMENT.CONFLICT', messageKey: 'errors.admin_shifts_management.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SHIFTS_MANAGEMENT.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_shifts_management.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SHIFTS_MANAGEMENT.TRANSACTION_FAILED', messageKey: 'errors.admin_shifts_management.transactionFailed' },
} as const;
