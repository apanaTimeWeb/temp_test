// RESPONSIBILITY: Constants and error codes for admin seats management.
// FLOW: AdminSeatsManagementCommandController | AdminSeatsManagementQueryController | AdminSeatsManagementValidationException -> admin-seats-management.constants.ts

export const ADMIN_SEATS_MANAGEMENT_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_SEATS_MANAGEMENT_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_seats_management.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SEATS_MANAGEMENT.NOT_FOUND', messageKey: 'errors.admin_seats_management.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SEATS_MANAGEMENT.CONFLICT', messageKey: 'errors.admin_seats_management.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SEATS_MANAGEMENT.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_seats_management.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SEATS_MANAGEMENT.TRANSACTION_FAILED', messageKey: 'errors.admin_seats_management.transactionFailed' },
} as const;
