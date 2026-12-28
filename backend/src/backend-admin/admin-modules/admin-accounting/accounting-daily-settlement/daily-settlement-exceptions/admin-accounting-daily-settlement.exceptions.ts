// RESPONSIBILITY: Typed HTTP exceptions with structured errorCode and i18n messageKey for daily settlements (Rule 6, Rule 64, Rule 98, Rule 107).
// FLOW: AdminAccountingDailySettlementService -> typed exception -> global exception filter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ACCOUNTING_SETTLEMENT_ERRORS } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';

import type { ValidationErrorItem } from '@/core/types/api-response.types.js';

export class AdminAccountingSettlementValidationException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.messageKey;
  readonly validationErrors?: readonly ValidationErrorItem[];

  constructor(detail?: string, validationErrors?: readonly ValidationErrorItem[]) {
    super(
      {
        error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.VALIDATION_FAILED.defaultMessage,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
    this.validationErrors = validationErrors;
  }
}

export class AdminAccountingSettlementInvalidDateRangeException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.INVALID_DATE_RANGE.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.INVALID_DATE_RANGE.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.INVALID_DATE_RANGE.error,
        errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.INVALID_DATE_RANGE.errorCode,
        messageKey: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.INVALID_DATE_RANGE.messageKey,
        message: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.INVALID_DATE_RANGE.defaultMessage,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAccountingSettlementActorRequiredException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.ACTOR_REQUIRED.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.ACTOR_REQUIRED.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.ACTOR_REQUIRED.error,
        errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.ACTOR_REQUIRED.errorCode,
        messageKey: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.ACTOR_REQUIRED.messageKey,
        message: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.ACTOR_REQUIRED.defaultMessage,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminAccountingSettlementBranchNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.BRANCH_NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.BRANCH_NOT_FOUND.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.BRANCH_NOT_FOUND.error,
        errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.BRANCH_NOT_FOUND.errorCode,
        messageKey: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.BRANCH_NOT_FOUND.messageKey,
        message: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.BRANCH_NOT_FOUND.defaultMessage,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminAccountingSettlementNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.messageKey,
        message: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.NOT_FOUND.defaultMessage,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminAccountingSettlementConflictException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.messageKey;

  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.error,
        errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.CONFLICT.defaultMessage,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminAccountingSettlementDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.defaultMessage,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminAccountingSettlementTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_ACCOUNTING_SETTLEMENT_ERRORS.TRANSACTION_FAILED.defaultMessage,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
