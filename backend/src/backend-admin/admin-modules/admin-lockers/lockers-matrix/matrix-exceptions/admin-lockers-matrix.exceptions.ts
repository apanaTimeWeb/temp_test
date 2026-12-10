// RESPONSIBILITY: Typed exceptions for lockers matrix.
// FLOW: AdminLockersMatrixService -> AdminLockersMatrixValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_LOCKERS_MATRIX_ERRORS } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';

export class AdminLockersMatrixValidationException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_LOCKERS_MATRIX_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_LOCKERS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_LOCKERS_MATRIX_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminLockersMatrixNotFoundException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_LOCKERS_MATRIX_ERRORS.NOT_FOUND.error, errorCode: ADMIN_LOCKERS_MATRIX_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.LOCKERS_MATRIX.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminLockersMatrixConflictException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_LOCKERS_MATRIX_ERRORS.CONFLICT.error, errorCode: ADMIN_LOCKERS_MATRIX_ERRORS.CONFLICT.errorCode, message: 'ADMIN.LOCKERS_MATRIX.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminLockersMatrixDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_LOCKERS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_LOCKERS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.LOCKERS_MATRIX.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminLockersMatrixTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_LOCKERS_MATRIX_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_LOCKERS_MATRIX_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.LOCKERS_MATRIX.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
