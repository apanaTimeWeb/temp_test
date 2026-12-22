// RESPONSIBILITY: Typed NestJS HTTP exceptions for manager security deposits.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_SECURITY_DEPOSITS_ERRORS } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';

export class ManagerFinanceSecurityDepositsValidationException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerFinanceSecurityDepositsForbiddenException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_DEPOSITS_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SECURITY_DEPOSITS_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_SECURITY_DEPOSITS_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_SECURITY_DEPOSITS_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerFinanceSecurityDepositsConflictException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_DEPOSITS_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SECURITY_DEPOSITS_ERRORS.CONFLICT.error,
        errorCode: MANAGER_SECURITY_DEPOSITS_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_SECURITY_DEPOSITS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerFinanceSecurityDepositsNotFoundException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_DEPOSITS_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SECURITY_DEPOSITS_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_SECURITY_DEPOSITS_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_SECURITY_DEPOSITS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerFinanceSecurityDepositsDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerFinanceSecurityDepositsTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
