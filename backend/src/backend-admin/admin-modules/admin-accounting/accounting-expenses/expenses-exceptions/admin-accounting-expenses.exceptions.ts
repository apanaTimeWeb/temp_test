// RESPONSIBILITY: Typed exceptions for accounting expenses.
// FLOW: AdminAccountingExpensesService -> AdminAccountingExpensesValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ACCOUNTING_EXPENSES_ERRORS } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';

export class AdminAccountingExpensesValidationException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.messageKey }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminAccountingExpensesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.error, errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.ACCOUNTING_EXPENSES.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminAccountingExpensesConflictException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.error, errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.errorCode, message: detail ?? 'ADMIN.ACCOUNTING_EXPENSES.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminAccountingExpensesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.ACCOUNTING_EXPENSES.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminAccountingExpensesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.ACCOUNTING_EXPENSES.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
