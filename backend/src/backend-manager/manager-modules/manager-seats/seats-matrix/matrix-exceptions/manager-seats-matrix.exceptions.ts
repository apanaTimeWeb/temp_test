// RESPONSIBILITY: Typed HTTP exceptions with dotted errorCodes for manager seats matrix.
// FLOW: repositories | services | guard helper -> typed HttpException -> HTTP error response

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_SEATS_MATRIX_ERRORS } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';

export class ManagerSeatsMatrixValidationException extends HttpException {
  readonly errorCode = MANAGER_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_SEATS_MATRIX_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerSeatsMatrixForbiddenException extends HttpException {
  readonly errorCode = MANAGER_SEATS_MATRIX_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEATS_MATRIX_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_SEATS_MATRIX_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_SEATS_MATRIX_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerSeatsMatrixConflictException extends HttpException {
  readonly errorCode = MANAGER_SEATS_MATRIX_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEATS_MATRIX_ERRORS.CONFLICT.error,
        errorCode: MANAGER_SEATS_MATRIX_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_SEATS_MATRIX_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerSeatsMatrixNotFoundException extends HttpException {
  readonly errorCode = MANAGER_SEATS_MATRIX_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEATS_MATRIX_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_SEATS_MATRIX_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_SEATS_MATRIX_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerSeatsMatrixDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_SEATS_MATRIX_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerSeatsMatrixTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_SEATS_MATRIX_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SEATS_MATRIX_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_SEATS_MATRIX_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_SEATS_MATRIX_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
