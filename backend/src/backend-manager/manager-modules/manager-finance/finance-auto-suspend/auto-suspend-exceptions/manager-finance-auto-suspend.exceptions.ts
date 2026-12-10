// RESPONSIBILITY: Typed exceptions for manager finance auto-suspend.
// FLOW: ManagerFinanceAutoSuspendRepository | ManagerFinanceAutoSuspendService -> ManagerFinanceAutoSuspendValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_AUTO_SUSPEND_ERRORS } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';

export class ManagerFinanceAutoSuspendValidationException extends HttpException {
  readonly errorCode = MANAGER_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerFinanceAutoSuspendNotFoundException extends HttpException {
  readonly errorCode = MANAGER_AUTO_SUSPEND_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_AUTO_SUSPEND_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_AUTO_SUSPEND_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_AUTO_SUSPEND_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerFinanceAutoSuspendDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerFinanceAutoSuspendTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
