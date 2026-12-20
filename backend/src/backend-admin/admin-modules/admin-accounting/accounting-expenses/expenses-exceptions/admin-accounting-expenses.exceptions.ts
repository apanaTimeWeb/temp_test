// RESPONSIBILITY: Typed HTTP exceptions with structured errorCode, messageKey, and validationErrors for accounting expenses (Rule 6, Rule 64, Rule 98, Rule 107).
// FLOW: AdminAccountingExpensesService -> typed exception -> global exception filter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ACCOUNTING_EXPENSES_ERRORS } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';

import type { ValidationErrorItem } from '@/core/types/api-response.types.js';

export class AdminAccountingExpensesValidationException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.messageKey;
  readonly validationErrors?: readonly ValidationErrorItem[];

  constructor(detail?: string, validationErrors?: readonly ValidationErrorItem[]) {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_ACCOUNTING_EXPENSES_ERRORS.VALIDATION_FAILED.defaultMessage,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
    this.validationErrors = validationErrors;
  }
}

export class AdminAccountingExpensesInvalidDateRangeException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.INVALID_DATE_RANGE.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.INVALID_DATE_RANGE.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.INVALID_DATE_RANGE.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.INVALID_DATE_RANGE.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.INVALID_DATE_RANGE.messageKey,
        message: ADMIN_ACCOUNTING_EXPENSES_ERRORS.INVALID_DATE_RANGE.defaultMessage,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAccountingExpensesActorRequiredException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.ACTOR_REQUIRED.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.ACTOR_REQUIRED.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.ACTOR_REQUIRED.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.ACTOR_REQUIRED.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.ACTOR_REQUIRED.messageKey,
        message: ADMIN_ACCOUNTING_EXPENSES_ERRORS.ACTOR_REQUIRED.defaultMessage,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminAccountingExpensesBranchNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.BRANCH_NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.BRANCH_NOT_FOUND.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.BRANCH_NOT_FOUND.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.BRANCH_NOT_FOUND.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.BRANCH_NOT_FOUND.messageKey,
        message: ADMIN_ACCOUNTING_EXPENSES_ERRORS.BRANCH_NOT_FOUND.defaultMessage,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminAccountingExpensesCategoryNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.CATEGORY_NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.CATEGORY_NOT_FOUND.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CATEGORY_NOT_FOUND.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CATEGORY_NOT_FOUND.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CATEGORY_NOT_FOUND.messageKey,
        message: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CATEGORY_NOT_FOUND.defaultMessage,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminAccountingExpensesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.messageKey,
        message: ADMIN_ACCOUNTING_EXPENSES_ERRORS.NOT_FOUND.defaultMessage,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminAccountingExpensesConflictException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.messageKey;

  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_ACCOUNTING_EXPENSES_ERRORS.CONFLICT.defaultMessage,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminAccountingExpensesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_ACCOUNTING_EXPENSES_ERRORS.DATABASE_UNAVAILABLE.defaultMessage,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminAccountingExpensesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_ACCOUNTING_EXPENSES_ERRORS.TRANSACTION_FAILED.defaultMessage,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
