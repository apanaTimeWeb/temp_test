// RESPONSIBILITY: Typed NestJS HTTP exceptions for manager members directory.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_MEMBERS_DIRECTORY_ERRORS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';

export class ManagerMembersDirectoryValidationException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerMembersDirectoryForbiddenException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_DIRECTORY_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_DIRECTORY_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_MEMBERS_DIRECTORY_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_MEMBERS_DIRECTORY_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerMembersDirectoryConflictException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_DIRECTORY_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_DIRECTORY_ERRORS.CONFLICT.error,
        errorCode: MANAGER_MEMBERS_DIRECTORY_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_MEMBERS_DIRECTORY_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerMembersDirectoryNotFoundException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerMembersDirectoryDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerMembersDirectoryTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
