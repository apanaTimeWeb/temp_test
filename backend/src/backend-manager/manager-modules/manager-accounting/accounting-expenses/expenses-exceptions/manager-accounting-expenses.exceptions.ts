// RESPONSIBILITY: Typed exceptions for manager branch expenses.
// FLOW: ManagerAccountingExpensesRepository | ManagerAccountingExpensesService -> ManagerAccountingExpensesValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_EXPENSES_ERRORS } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';

export class ManagerAccountingExpensesValidationException extends HttpException {
  readonly errorCode = MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAccountingExpensesNotFoundException extends HttpException {
  readonly errorCode = MANAGER_EXPENSES_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_EXPENSES_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_EXPENSES_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_EXPENSES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAccountingExpensesDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAccountingExpensesTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_EXPENSES_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_EXPENSES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_EXPENSES_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_EXPENSES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
