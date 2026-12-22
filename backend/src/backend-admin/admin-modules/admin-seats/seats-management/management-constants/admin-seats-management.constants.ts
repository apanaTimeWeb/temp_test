// RESPONSIBILITY: Constants, allowlists, messages, and error codes for admin seats management.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-seats-management.constants.ts

export const ADMIN_SEATS_MANAGEMENT_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_SEATS_MANAGEMENT_EVENT_SCHEMA_VERSION = 1 as const;

export const SEAT_STATUS_VALUES = ['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'] as const;
export const SEAT_FORMAT_VALUES = ['json', 'rag'] as const;
export const SEAT_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SEAT_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_SEATS_MANAGEMENT_MESSAGES = {
  LISTED: 'ADMIN.SEATS_LISTED',
  CREATED: 'ADMIN.SEAT_CREATED',
  UPDATED: 'ADMIN.SEAT_UPDATED',
  DELETED: 'ADMIN.SEAT_DELETED',
} as const;

export const ADMIN_SEATS_MANAGEMENT_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_seats_management.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.SEATS_MANAGEMENT.UNAUTHORIZED', messageKey: 'errors.admin_seats_management.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SEATS_MANAGEMENT.NOT_FOUND', messageKey: 'errors.admin_seats_management.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SEATS_MANAGEMENT.CONFLICT', messageKey: 'errors.admin_seats_management.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SEATS_MANAGEMENT.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_seats_management.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SEATS_MANAGEMENT.TRANSACTION_FAILED', messageKey: 'errors.admin_seats_management.transactionFailed' },
} as const;
