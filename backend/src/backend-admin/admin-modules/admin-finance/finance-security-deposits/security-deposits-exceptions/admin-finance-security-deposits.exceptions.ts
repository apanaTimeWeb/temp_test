// RESPONSIBILITY: Typed exceptions for security deposits.
// FLOW: AdminFinanceSecurityDepositsService -> AdminFinanceDepositsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-constants/admin-finance-security-deposits.constants.js';

export class AdminFinanceDepositsValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminFinanceDepositsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.NOT_FOUND.error, errorCode: ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.FINANCE_DEPOSITS.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminFinanceDepositsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.FINANCE_DEPOSITS.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminFinanceDepositsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_FINANCE_SECURITY_DEPOSITS_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.FINANCE_DEPOSITS.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
