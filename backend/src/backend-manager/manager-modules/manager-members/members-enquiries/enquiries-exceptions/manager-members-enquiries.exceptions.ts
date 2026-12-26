// RESPONSIBILITY: Typed NestJS HTTP exceptions for manager CRM enquiries.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_MEMBERS_ENQUIRIES_ERRORS } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';

export class ManagerMembersEnquiriesValidationException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_MEMBERS_ENQUIRIES_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerMembersEnquiriesForbiddenException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ENQUIRIES_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_ENQUIRIES_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_MEMBERS_ENQUIRIES_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_MEMBERS_ENQUIRIES_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerMembersEnquiriesNotFoundException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_MEMBERS_ENQUIRIES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerMembersEnquiriesConflictException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.error,
        errorCode: MANAGER_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_MEMBERS_ENQUIRIES_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerMembersEnquiriesDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_MEMBERS_ENQUIRIES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerMembersEnquiriesTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_MEMBERS_ENQUIRIES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
