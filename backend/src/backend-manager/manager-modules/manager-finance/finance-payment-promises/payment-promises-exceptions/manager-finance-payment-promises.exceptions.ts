// RESPONSIBILITY: Typed exceptions for manager payment promises.
// FLOW: ManagerFinancePaymentPromisesRepository | ManagerFinancePaymentPromisesService -> ManagerFinancePaymentPromisesValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_PAYMENT_PROMISES_ERRORS } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';

export class ManagerFinancePaymentPromisesValidationException extends HttpException {
  readonly errorCode = MANAGER_PAYMENT_PROMISES_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_PAYMENT_PROMISES_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_PAYMENT_PROMISES_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_PAYMENT_PROMISES_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerFinancePaymentPromisesNotFoundException extends HttpException {
  readonly errorCode = MANAGER_PAYMENT_PROMISES_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_PAYMENT_PROMISES_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_PAYMENT_PROMISES_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_PAYMENT_PROMISES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerFinancePaymentPromisesDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_PAYMENT_PROMISES_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_PAYMENT_PROMISES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_PAYMENT_PROMISES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_PAYMENT_PROMISES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerFinancePaymentPromisesTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_PAYMENT_PROMISES_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_PAYMENT_PROMISES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_PAYMENT_PROMISES_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_PAYMENT_PROMISES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
