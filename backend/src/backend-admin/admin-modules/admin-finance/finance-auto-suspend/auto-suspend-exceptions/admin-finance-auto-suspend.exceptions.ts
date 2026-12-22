// RESPONSIBILITY: Typed exceptions with errorCode, messageKey, and validationErrors for finance auto-suspend.
// FLOW: service | repositories -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_AUTO_SUSPEND_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';

import type { AutoSuspendValidationError } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-types/admin-finance-auto-suspend.types.js';

export class AdminFinanceAutoSuspendUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminFinanceAutoSuspendValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AutoSuspendValidationError[]) {
    super(
      {
        error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminFinanceAutoSuspendNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminFinanceAutoSuspendConflictException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.CONFLICT.error,
        errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminFinanceAutoSuspendDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminFinanceAutoSuspendTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
