// RESPONSIBILITY: Typed NestJS HTTP exceptions with dotted Rule 64 error codes for member ID cards.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_ID_CARD_ERRORS } from '@/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-constants/manager-members-id-card-generator.constants.js';

export class ManagerMembersIdCardValidationException extends HttpException {
  readonly errorCode = MANAGER_ID_CARD_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ID_CARD_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_ID_CARD_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_ID_CARD_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerMembersIdCardForbiddenException extends HttpException {
  readonly errorCode = MANAGER_ID_CARD_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ID_CARD_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_ID_CARD_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_ID_CARD_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerMembersIdCardConflictException extends HttpException {
  readonly errorCode = MANAGER_ID_CARD_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ID_CARD_ERRORS.CONFLICT.error,
        errorCode: MANAGER_ID_CARD_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_ID_CARD_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerMembersIdCardNotFoundException extends HttpException {
  readonly errorCode = MANAGER_ID_CARD_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ID_CARD_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_ID_CARD_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_ID_CARD_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerMembersIdCardDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_ID_CARD_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ID_CARD_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_ID_CARD_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_ID_CARD_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerMembersIdCardTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_ID_CARD_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ID_CARD_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_ID_CARD_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_ID_CARD_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
