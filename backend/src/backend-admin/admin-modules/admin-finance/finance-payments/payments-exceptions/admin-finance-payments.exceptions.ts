// RESPONSIBILITY: Typed exceptions for finance payments.
// FLOW: AdminFinancePaymentsService -> AdminFinancePaymentsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_PAYMENTS_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants.js';

export class AdminFinancePaymentsValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_FINANCE_PAYMENTS_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminFinancePaymentsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.error, errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.FINANCE_PAYMENTS.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminFinancePaymentsConflictException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.error, errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.CONFLICT.errorCode, message: 'ADMIN.FINANCE_PAYMENTS.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminFinancePaymentsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.FINANCE_PAYMENTS.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminFinancePaymentsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_FINANCE_PAYMENTS_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.FINANCE_PAYMENTS.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
