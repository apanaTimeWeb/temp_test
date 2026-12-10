// RESPONSIBILITY: Constants and error codes for admin shifts management.
// FLOW: AdminShiftsManagementCommandController | AdminShiftsManagementQueryController | AdminShiftsManagementValidationException -> admin-shifts-management.constants.ts

export const ADMIN_SHIFTS_MANAGEMENT_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_SHIFTS_MANAGEMENT_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_shifts_management.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SHIFTS_MANAGEMENT.NOT_FOUND', messageKey: 'errors.admin_shifts_management.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SHIFTS_MANAGEMENT.CONFLICT', messageKey: 'errors.admin_shifts_management.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SHIFTS_MANAGEMENT.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_shifts_management.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SHIFTS_MANAGEMENT.TRANSACTION_FAILED', messageKey: 'errors.admin_shifts_management.transactionFailed' },
} as const;
