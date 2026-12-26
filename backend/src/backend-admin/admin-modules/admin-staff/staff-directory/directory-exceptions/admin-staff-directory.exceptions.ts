// RESPONSIBILITY: Typed exceptions with messageKey and optional validationErrors for staff directory.
// FLOW: service | repositories -> admin-staff-directory.exceptions.ts -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_STAFF_DIRECTORY_ERRORS } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';

export class AdminStaffDirectoryValidationException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminStaffDirectoryUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_STAFF_DIRECTORY_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_STAFF_DIRECTORY_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_STAFF_DIRECTORY_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminStaffDirectoryForbiddenException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.FORBIDDEN.errorCode;
  readonly messageKey = ADMIN_STAFF_DIRECTORY_ERRORS.FORBIDDEN.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.FORBIDDEN.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.FORBIDDEN.errorCode,
        messageKey: ADMIN_STAFF_DIRECTORY_ERRORS.FORBIDDEN.messageKey,
        message: detail ?? ADMIN_STAFF_DIRECTORY_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class AdminStaffDirectoryNotFoundException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminStaffDirectoryConflictException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminStaffDirectoryDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminStaffDirectoryTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
