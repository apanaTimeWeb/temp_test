// RESPONSIBILITY: Constants, allowlists, events, messages, and error codes for admin lockers matrix.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-lockers-matrix.constants.ts

export const ADMIN_LOCKERS_MATRIX_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_LOCKERS_MATRIX_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_LOCKERS_MATRIX_EVENT_SCHEMA_VERSION = 1 as const;

export const ADMIN_LOCKER_STATUSES = ['FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'] as const;
export const ADMIN_LOCKER_FORMATS = ['json', 'rag'] as const;

export const LOCKER_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const LOCKER_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_LOCKERS_MATRIX_EVENTS = {
  CREATED: 'ADMIN.LOCKERS_MATRIX.CREATED',
  BULK_CREATED: 'ADMIN.LOCKERS_MATRIX.BULK_CREATED',
  UPDATED: 'ADMIN.LOCKERS_MATRIX.UPDATED',
  DELETED: 'ADMIN.LOCKERS_MATRIX.DELETED',
  BULK_DELETED: 'ADMIN.LOCKERS_MATRIX.BULK_DELETED',
  POLICY_UPDATED: 'ADMIN.LOCKERS_MATRIX.POLICY_UPDATED',
} as const;

export const ADMIN_LOCKERS_MATRIX_MESSAGES = {
  LISTED: 'ADMIN.LOCKERS_LISTED',
  CREATED: 'ADMIN.LOCKER_CREATED',
  BULK_CREATED: 'ADMIN.LOCKERS_BULK_CREATED',
  UPDATED: 'ADMIN.LOCKER_UPDATED',
  DELETED: 'ADMIN.LOCKER_DELETED',
  BULK_DELETED: 'ADMIN.LOCKERS_BULK_DELETED',
  POLICY_FETCHED: 'ADMIN.LOCKER_POLICY_FETCHED',
  POLICY_SAVED: 'ADMIN.LOCKER_POLICY_SAVED',
} as const;

export const ADMIN_LOCKERS_MATRIX_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_lockers_matrix.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.LOCKERS_MATRIX.UNAUTHORIZED', messageKey: 'errors.admin_lockers_matrix.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.LOCKERS_MATRIX.NOT_FOUND', messageKey: 'errors.admin_lockers_matrix.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.LOCKERS_MATRIX.CONFLICT', messageKey: 'errors.admin_lockers_matrix.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.LOCKERS_MATRIX.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_lockers_matrix.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.LOCKERS_MATRIX.TRANSACTION_FAILED', messageKey: 'errors.admin_lockers_matrix.transactionFailed' },
} as const;
