// RESPONSIBILITY: Typed exceptions with errorCode, messageKey, and validationErrors for finance payments.
// FLOW: service | repositories -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_PAYMENTS_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';

import type { AdminFinancePaymentValidationError } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types.js';

export class AdminFinancePaymentsUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_FINANCE_PAYMENTS_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_PAYMENTS_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_FINANCE_PAYMENTS_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_FINANCE_PAYMENTS_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminFinancePaymentsValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>, validationErrors?: AdminFinancePaymentValidationError[]) {
    super(
      {
        error: ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.messageKey,
        ...(fieldErrors ? { fieldErrors } : {}),
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminFinancePaymentsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminFinancePaymentsConflictException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.error,
        errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminFinancePaymentsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminFinancePaymentsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
