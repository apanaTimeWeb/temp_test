// RESPONSIBILITY: Typed NestJS HTTP exceptions for manager fines and payments.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_FINES_PAYMENTS_ERRORS } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';

export class ManagerFinanceFinesPaymentsValidationException extends HttpException {
  readonly errorCode = MANAGER_FINES_PAYMENTS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_FINES_PAYMENTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_FINES_PAYMENTS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_FINES_PAYMENTS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerFinanceFinesPaymentsForbiddenException extends HttpException {
  readonly errorCode = MANAGER_FINES_PAYMENTS_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_FINES_PAYMENTS_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_FINES_PAYMENTS_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_FINES_PAYMENTS_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerFinanceFinesPaymentsConflictException extends HttpException {
  readonly errorCode = MANAGER_FINES_PAYMENTS_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_FINES_PAYMENTS_ERRORS.CONFLICT.error,
        errorCode: MANAGER_FINES_PAYMENTS_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_FINES_PAYMENTS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerFinanceFinesPaymentsNotFoundException extends HttpException {
  readonly errorCode = MANAGER_FINES_PAYMENTS_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_FINES_PAYMENTS_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_FINES_PAYMENTS_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_FINES_PAYMENTS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerFinanceFinesPaymentsDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_FINES_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_FINES_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_FINES_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_FINES_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerFinanceFinesPaymentsTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_FINES_PAYMENTS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_FINES_PAYMENTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_FINES_PAYMENTS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_FINES_PAYMENTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
