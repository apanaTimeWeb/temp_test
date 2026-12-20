// RESPONSIBILITY: Typed exceptions with messageKey and validationErrors for admin seats matrix.
// FLOW: AdminSeatsMatrixService | repositories -> typed exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SEATS_MATRIX_ERRORS } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-constants/admin-seats-matrix.constants.js';

export interface MatrixValidationErrorItem {
  readonly field: string;
  readonly message: string;
}

export class AdminSeatsMatrixValidationException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: MatrixValidationErrorItem[]) {
    super(
      {
        error: ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminSeatsMatrixUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_SEATS_MATRIX_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SEATS_MATRIX_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_SEATS_MATRIX_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_SEATS_MATRIX_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_SEATS_MATRIX_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminSeatsMatrixNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_SEATS_MATRIX_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminSeatsMatrixConflictException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.error,
        errorCode: ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_SEATS_MATRIX_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminSeatsMatrixDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminSeatsMatrixQueryFailedException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.errorCode;
  readonly messageKey = ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.error,
        errorCode: ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.errorCode,
        messageKey: ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.messageKey,
        message: ADMIN_SEATS_MATRIX_ERRORS.QUERY_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
