// RESPONSIBILITY: Typed exceptions with messageKey and validationErrors for admin seats management.
// FLOW: AdminSeatsManagementService | repositories -> typed exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SEATS_MANAGEMENT_ERRORS } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-constants/admin-seats-management.constants.js';

export interface SeatValidationErrorItem {
  readonly field: string;
  readonly message: string;
}

export class AdminSeatsManagementValidationException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: SeatValidationErrorItem[]) {
    super(
      {
        error: ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_SEATS_MANAGEMENT_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminSeatsManagementUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_SEATS_MANAGEMENT_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SEATS_MANAGEMENT_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_SEATS_MANAGEMENT_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_SEATS_MANAGEMENT_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminSeatsManagementNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_SEATS_MANAGEMENT_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminSeatsManagementConflictException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.error,
        errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_SEATS_MANAGEMENT_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminSeatsManagementDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_SEATS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminSeatsManagementTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_SEATS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
