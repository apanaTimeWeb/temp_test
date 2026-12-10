// RESPONSIBILITY: Typed exceptions for finance auto-suspend.
// FLOW: AdminFinanceAutoSuspendService -> AdminFinanceAutoSuspendValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_AUTO_SUSPEND_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';

export class AdminFinanceAutoSuspendValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.VALIDATION_FAILED.messageKey }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminFinanceAutoSuspendNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.error, errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.FINANCE_AUTO_SUSPEND.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminFinanceAutoSuspendDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.FINANCE_AUTO_SUSPEND.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminFinanceAutoSuspendTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_FINANCE_AUTO_SUSPEND_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.FINANCE_AUTO_SUSPEND.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
