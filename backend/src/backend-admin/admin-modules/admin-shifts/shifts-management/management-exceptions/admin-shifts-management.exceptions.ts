// RESPONSIBILITY: Typed exceptions for admin shifts management (Rule 6, Rule 64).
// FLOW: AdminShiftsManagementService -> AdminShiftsManagementValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SHIFTS_MANAGEMENT_ERRORS } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';

export class AdminShiftsManagementValidationException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminShiftsManagementNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.NOT_FOUND.error, errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.SHIFTS_MANAGEMENT.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminShiftsManagementConflictException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.CONFLICT.error, errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.CONFLICT.errorCode, message: 'ADMIN.SHIFTS_MANAGEMENT.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminShiftsManagementDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.SHIFTS_MANAGEMENT.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminShiftsManagementTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.SHIFTS_MANAGEMENT.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
