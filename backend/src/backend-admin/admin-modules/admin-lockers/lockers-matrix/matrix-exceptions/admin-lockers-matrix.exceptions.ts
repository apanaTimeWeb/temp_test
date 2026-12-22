// RESPONSIBILITY: Typed HTTP exceptions for lockers matrix with canonical errorCode and messageKey.
// FLOW: AdminLockersMatrixService | repositories -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_LOCKERS_MATRIX_ERRORS } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-constants/admin-lockers-matrix.constants.js';

export class AdminLockersMatrixValidationException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Array<{ field: string; message: string }>) {
    const spec = ADMIN_LOCKERS_MATRIX_ERRORS.VALIDATION_FAILED;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey, ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}) },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminLockersMatrixUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.UNAUTHORIZED.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_LOCKERS_MATRIX_ERRORS.UNAUTHORIZED;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.UNAUTHORIZED);
  }
}

export class AdminLockersMatrixNotFoundException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.NOT_FOUND.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_LOCKERS_MATRIX_ERRORS.NOT_FOUND;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.NOT_FOUND);
  }
}

export class AdminLockersMatrixConflictException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_LOCKERS_MATRIX_ERRORS.CONFLICT;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.CONFLICT);
  }
}

export class AdminLockersMatrixDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    const spec = ADMIN_LOCKERS_MATRIX_ERRORS.DATABASE_UNAVAILABLE;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminLockersMatrixTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_LOCKERS_MATRIX_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    const spec = ADMIN_LOCKERS_MATRIX_ERRORS.TRANSACTION_FAILED;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
