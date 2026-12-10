// RESPONSIBILITY: Constants and rate-tier for admin lockers matrix.
// FLOW: AdminLockersMatrixCommandController | AdminLockersMatrixQueryController | AdminLockersMatrixValidationException -> admin-lockers-matrix.constants.ts

export const ADMIN_LOCKERS_MATRIX_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_LOCKERS_MATRIX_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_lockers_matrix.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.LOCKERS_MATRIX.NOT_FOUND', messageKey: 'errors.admin_lockers_matrix.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.LOCKERS_MATRIX.CONFLICT', messageKey: 'errors.admin_lockers_matrix.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.LOCKERS_MATRIX.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_lockers_matrix.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.LOCKERS_MATRIX.TRANSACTION_FAILED', messageKey: 'errors.admin_lockers_matrix.transactionFailed' },
} as const;
