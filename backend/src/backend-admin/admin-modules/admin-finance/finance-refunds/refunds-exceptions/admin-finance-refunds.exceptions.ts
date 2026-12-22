// RESPONSIBILITY: Typed HTTP exceptions for finance refunds with canonical errorCode and messageKey.
// FLOW: AdminFinanceRefundsService | repositories -> admin-finance-refunds.exceptions.ts -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_REFUNDS_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-constants/admin-finance-refunds.constants.js';

export class AdminFinanceRefundsValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Array<{ field: string; message: string }>) {
    const spec = ADMIN_FINANCE_REFUNDS_ERRORS.VALIDATION_FAILED;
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

export class AdminFinanceRefundsUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.UNAUTHORIZED.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_FINANCE_REFUNDS_ERRORS.UNAUTHORIZED;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminFinanceRefundsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.NOT_FOUND.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_FINANCE_REFUNDS_ERRORS.NOT_FOUND;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminFinanceRefundsConflictException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_FINANCE_REFUNDS_ERRORS.CONFLICT;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminFinanceRefundsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    const spec = ADMIN_FINANCE_REFUNDS_ERRORS.DATABASE_UNAVAILABLE;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminFinanceRefundsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    const spec = ADMIN_FINANCE_REFUNDS_ERRORS.TRANSACTION_FAILED;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
