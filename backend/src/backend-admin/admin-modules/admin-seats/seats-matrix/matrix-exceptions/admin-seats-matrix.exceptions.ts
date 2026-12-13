// RESPONSIBILITY: Typed exceptions for admin seats matrix.
// FLOW: AdminSeatsMatrixService -> AdminSeatsMatrixValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SEATS_MATRIX_ERRORS } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';

export class AdminSeatsMatrixValidationException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.messageKey }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminSeatsMatrixNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.error, errorCode: ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.SEATS_MATRIX.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminSeatsMatrixConflictException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.error, errorCode: ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.errorCode, message: detail ?? 'ADMIN.SEATS_MATRIX.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminSeatsMatrixDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.SEATS_MATRIX.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminSeatsMatrixQueryFailedException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.error, errorCode: ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.errorCode, message: 'ADMIN.SEATS_MATRIX.QUERY_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
