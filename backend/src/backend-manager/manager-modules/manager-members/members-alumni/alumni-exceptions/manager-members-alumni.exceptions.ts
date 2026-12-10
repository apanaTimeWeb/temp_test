// RESPONSIBILITY: Typed exceptions for manager members alumni records.
// FLOW: ManagerMembersAlumniRepository | ManagerMembersAlumniService -> ManagerMembersAlumniValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_MEMBERS_ALUMNI_ERRORS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';

export class ManagerMembersAlumniValidationException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ALUMNI_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_ALUMNI_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_MEMBERS_ALUMNI_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_MEMBERS_ALUMNI_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerMembersAlumniNotFoundException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ALUMNI_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_ALUMNI_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_MEMBERS_ALUMNI_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_MEMBERS_ALUMNI_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerMembersAlumniDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ALUMNI_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MEMBERS_ALUMNI_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_MEMBERS_ALUMNI_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_MEMBERS_ALUMNI_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerMembersAlumniTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ALUMNI_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MEMBERS_ALUMNI_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_MEMBERS_ALUMNI_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_MEMBERS_ALUMNI_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
