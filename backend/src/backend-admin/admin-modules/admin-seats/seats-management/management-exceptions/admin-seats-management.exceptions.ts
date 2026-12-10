// RESPONSIBILITY: Typed exceptions for admin seats management (Rule 6, Rule 64).
// FLOW: AdminSeatsManagementService -> AdminSeatsManagementValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SEATS_MANAGEMENT_ERRORS } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';

export class AdminSeatsManagementValidationException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminSeatsManagementNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.error, errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.SEATS_MANAGEMENT.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminSeatsManagementConflictException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.error, errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.errorCode, message: 'ADMIN.SEATS_MANAGEMENT.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminSeatsManagementDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.SEATS_MANAGEMENT.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminSeatsManagementTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.SEATS_MANAGEMENT.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
