// RESPONSIBILITY: Typed exceptions for staff directory.
// FLOW: AdminStaffDirectoryRepository | AdminStaffDirectoryRepositoryBase | AdminStaffDirectoryService -> AdminStaffDirectoryValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_STAFF_DIRECTORY_ERRORS } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-constants/admin-staff-directory.constants.js';

export class AdminStaffDirectoryValidationException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_STAFF_DIRECTORY_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminStaffDirectoryNotFoundException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_STAFF_DIRECTORY_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminStaffDirectoryConflictException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.errorCode,
        message: detail ?? ADMIN_STAFF_DIRECTORY_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminStaffDirectoryDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_STAFF_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminStaffDirectoryTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_STAFF_DIRECTORY_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
