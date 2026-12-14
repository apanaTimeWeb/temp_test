// RESPONSIBILITY: Constants and rate-tier for admin seats matrix.
// FLOW: AdminSeatsMatrixCommandController | AdminSeatsMatrixQueryController | AdminSeatsMatrixValidationException -> admin-seats-matrix.constants.ts

export const ADMIN_SEATS_MATRIX_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_SEATS_MATRIX_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_seats_matrix.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SEATS_MATRIX.NOT_FOUND', messageKey: 'errors.admin_seats_matrix.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SEATS_MATRIX.CONFLICT', messageKey: 'errors.admin_seats_matrix.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SEATS_MATRIX.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_seats_matrix.databaseUnavailable' },
  QUERY_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SEATS_MATRIX.QUERY_FAILED', messageKey: 'errors.admin_seats_matrix.queryFailed' },
} as const;
