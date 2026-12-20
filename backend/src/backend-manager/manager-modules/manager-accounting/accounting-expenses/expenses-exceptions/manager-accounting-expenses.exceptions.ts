// RESPONSIBILITY: Typed HTTP exceptions with structured Rule 64 errorCode and i18n messageKey for manager branch expenses (Rule 6, Rule 107).
// FLOW: ManagerAccountingExpensesRepository | Service -> typed HttpException -> CoreApiExceptionFilter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_EXPENSES_ERRORS } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';

export class ManagerAccountingExpensesValidationException extends HttpException {
  readonly errorCode = MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? MANAGER_EXPENSES_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAccountingExpensesForbiddenException extends HttpException {
  readonly errorCode = MANAGER_EXPENSES_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_EXPENSES_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_EXPENSES_ERRORS.FORBIDDEN.errorCode,
        messageKey: MANAGER_EXPENSES_ERRORS.FORBIDDEN.messageKey,
        message: detail ?? MANAGER_EXPENSES_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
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
        messageKey: MANAGER_EXPENSES_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? MANAGER_EXPENSES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAccountingExpensesConflictException extends HttpException {
  readonly errorCode = MANAGER_EXPENSES_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_EXPENSES_ERRORS.CONFLICT.error,
        errorCode: MANAGER_EXPENSES_ERRORS.CONFLICT.errorCode,
        messageKey: MANAGER_EXPENSES_ERRORS.CONFLICT.messageKey,
        message: detail ?? MANAGER_EXPENSES_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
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
        messageKey: MANAGER_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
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
        messageKey: MANAGER_EXPENSES_ERRORS.TRANSACTION_FAILED.messageKey,
        message: MANAGER_EXPENSES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
