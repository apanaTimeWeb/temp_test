// RESPONSIBILITY: Constants, allowlists, messages, and error codes for admin seats matrix.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-seats-matrix.constants.ts

export const ADMIN_SEATS_MATRIX_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;
export const ADMIN_SEATS_MATRIX_EVENT_SCHEMA_VERSION = 1 as const;

export const SEAT_MATRIX_STATUS_VALUES = ['FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'] as const;
export const SEAT_MATRIX_CREATE_STATUS_VALUES = ['FREE', 'MAINTENANCE', 'BROKEN'] as const;
export const SEAT_MATRIX_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SEAT_MATRIX_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_SEATS_MATRIX_MESSAGES = {
  RETRIEVED: 'ADMIN.SEAT_MATRIX_RETRIEVED',
  OPTIONS_RETRIEVED: 'ADMIN.SEAT_MATRIX_OPTIONS_RETRIEVED',
  STATUS_UPDATED: 'ADMIN.SEAT_MATRIX_STATUS_UPDATED',
  SEAT_CREATED: 'ADMIN.SEAT_CREATED',
  SEATS_BULK_DELETED: 'ADMIN.SEATS_BULK_DELETED',
  SEAT_ALLOCATED: 'ADMIN.SEAT_ALLOCATED',
  SEAT_VACATED: 'ADMIN.SEAT_VACATED',
  SHIFT_UPDATED: 'ADMIN.SEAT_SHIFT_UPDATED',
} as const;

export const ADMIN_SEATS_MATRIX_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_seats_matrix.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.SEATS_MATRIX.UNAUTHORIZED', messageKey: 'errors.admin_seats_matrix.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SEATS_MATRIX.NOT_FOUND', messageKey: 'errors.admin_seats_matrix.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SEATS_MATRIX.CONFLICT', messageKey: 'errors.admin_seats_matrix.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SEATS_MATRIX.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_seats_matrix.databaseUnavailable' },
  QUERY_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SEATS_MATRIX.QUERY_FAILED', messageKey: 'errors.admin_seats_matrix.queryFailed' },
} as const;
