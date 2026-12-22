// RESPONSIBILITY: Typed NestJS HTTP exceptions for manager member subscriptions.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_SUBSCRIPTIONS_ERRORS } from '@/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-constants/manager-finance-subscriptions.constants.js';

export class ManagerFinanceSubscriptionsValidationException extends HttpException {
  readonly errorCode = MANAGER_SUBSCRIPTIONS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SUBSCRIPTIONS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_SUBSCRIPTIONS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_SUBSCRIPTIONS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerFinanceSubscriptionsForbiddenException extends HttpException {
  readonly errorCode = MANAGER_SUBSCRIPTIONS_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SUBSCRIPTIONS_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_SUBSCRIPTIONS_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_SUBSCRIPTIONS_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerFinanceSubscriptionsConflictException extends HttpException {
  readonly errorCode = MANAGER_SUBSCRIPTIONS_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SUBSCRIPTIONS_ERRORS.CONFLICT.error,
        errorCode: MANAGER_SUBSCRIPTIONS_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_SUBSCRIPTIONS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerFinanceSubscriptionsNotFoundException extends HttpException {
  readonly errorCode = MANAGER_SUBSCRIPTIONS_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SUBSCRIPTIONS_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_SUBSCRIPTIONS_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_SUBSCRIPTIONS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerFinanceSubscriptionsDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_SUBSCRIPTIONS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SUBSCRIPTIONS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_SUBSCRIPTIONS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_SUBSCRIPTIONS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerFinanceSubscriptionsTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_SUBSCRIPTIONS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SUBSCRIPTIONS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_SUBSCRIPTIONS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_SUBSCRIPTIONS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
