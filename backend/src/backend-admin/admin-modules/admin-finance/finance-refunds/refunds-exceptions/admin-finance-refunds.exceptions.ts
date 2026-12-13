// RESPONSIBILITY: Typed exceptions for finance refunds.
// FLOW: AdminFinanceRefundsService -> AdminFinanceRefundsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_REFUNDS_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-constants/admin-finance-refunds.constants.js';

export class AdminFinanceRefundsValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_FINANCE_REFUNDS_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_FINANCE_REFUNDS_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_FINANCE_REFUNDS_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminFinanceRefundsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_REFUNDS_ERRORS.NOT_FOUND.error, errorCode: ADMIN_FINANCE_REFUNDS_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.FINANCE_REFUNDS.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminFinanceRefundsConflictException extends HttpException {
  readonly errorCode = 'ADMIN_FINANCE_REFUNDS_CONFLICT';
  constructor(detail?: string) {
    super({ error: 'CONFLICT', errorCode: 'ADMIN_FINANCE_REFUNDS_CONFLICT', message: detail ?? 'ADMIN.FINANCE_REFUNDS.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminFinanceRefundsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_REFUNDS_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_FINANCE_REFUNDS_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.FINANCE_REFUNDS.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminFinanceRefundsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFUNDS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_REFUNDS_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_FINANCE_REFUNDS_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.FINANCE_REFUNDS.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
