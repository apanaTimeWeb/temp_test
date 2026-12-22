// RESPONSIBILITY: Typed HTTP exceptions for security deposits with canonical errorCode and messageKey.
// FLOW: AdminFinanceSecurityDepositsService -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';

export class AdminFinanceDepositsValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Array<{ field: string; message: string }>) {
    const spec = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED;
    super(
      {
        error: spec.error,
        errorCode: spec.errorCode,
        messageKey: spec.messageKey,
        message: detail ?? spec.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminFinanceDepositsUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.UNAUTHORIZED.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.UNAUTHORIZED;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminFinanceDepositsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.NOT_FOUND.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.NOT_FOUND;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminFinanceDepositsConflictException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.CONFLICT;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminFinanceDepositsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    const spec = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminFinanceDepositsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    const spec = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
