// RESPONSIBILITY: Typed NestJS HTTP exceptions for manager lockers management.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_LOCKERS_ERRORS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';

export class ManagerLockersManagementValidationException extends HttpException {
  readonly errorCode = MANAGER_LOCKERS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_LOCKERS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_LOCKERS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_LOCKERS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerLockersManagementForbiddenException extends HttpException {
  readonly errorCode = MANAGER_LOCKERS_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_LOCKERS_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_LOCKERS_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_LOCKERS_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerLockersManagementConflictException extends HttpException {
  readonly errorCode = MANAGER_LOCKERS_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_LOCKERS_ERRORS.CONFLICT.error,
        errorCode: MANAGER_LOCKERS_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_LOCKERS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerLockersManagementNotFoundException extends HttpException {
  readonly errorCode = MANAGER_LOCKERS_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_LOCKERS_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_LOCKERS_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_LOCKERS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerLockersManagementDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_LOCKERS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_LOCKERS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_LOCKERS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_LOCKERS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerLockersManagementTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_LOCKERS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_LOCKERS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_LOCKERS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_LOCKERS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
