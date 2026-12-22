// RESPONSIBILITY: Typed NestJS HTTP exceptions with dotted Rule 64 error codes for new admission.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_NEW_ADMISSION_ERRORS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';

export class ManagerNewAdmissionValidationException extends HttpException {
  readonly errorCode = MANAGER_NEW_ADMISSION_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NEW_ADMISSION_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_NEW_ADMISSION_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_NEW_ADMISSION_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerNewAdmissionForbiddenException extends HttpException {
  readonly errorCode = MANAGER_NEW_ADMISSION_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NEW_ADMISSION_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_NEW_ADMISSION_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_NEW_ADMISSION_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerNewAdmissionConflictException extends HttpException {
  readonly errorCode = MANAGER_NEW_ADMISSION_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NEW_ADMISSION_ERRORS.CONFLICT.error,
        errorCode: MANAGER_NEW_ADMISSION_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_NEW_ADMISSION_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerNewAdmissionNotFoundException extends HttpException {
  readonly errorCode = MANAGER_NEW_ADMISSION_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_NEW_ADMISSION_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_NEW_ADMISSION_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_NEW_ADMISSION_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerNewAdmissionDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_NEW_ADMISSION_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_NEW_ADMISSION_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_NEW_ADMISSION_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_NEW_ADMISSION_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerNewAdmissionTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_NEW_ADMISSION_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_NEW_ADMISSION_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_NEW_ADMISSION_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_NEW_ADMISSION_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
