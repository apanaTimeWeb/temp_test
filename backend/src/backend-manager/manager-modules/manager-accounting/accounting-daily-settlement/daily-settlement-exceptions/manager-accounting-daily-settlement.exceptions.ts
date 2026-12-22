// RESPONSIBILITY: Typed HTTP exceptions with structured Rule 64 errorCode and i18n messageKey for manager daily cash settlements (Rule 6, Rule 107).
// FLOW: ManagerAccountingDailySettlementService | Repository -> typed HttpException -> CoreApiExceptionFilter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_DAILY_SETTLEMENT_ERRORS } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';

export class ManagerAccountingDailySettlementValidationException extends HttpException {
  readonly errorCode = MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAccountingDailySettlementForbiddenException extends HttpException {
  readonly errorCode = MANAGER_DAILY_SETTLEMENT_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_DAILY_SETTLEMENT_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_DAILY_SETTLEMENT_ERRORS.FORBIDDEN.errorCode,
        messageKey: MANAGER_DAILY_SETTLEMENT_ERRORS.FORBIDDEN.messageKey,
        message: detail ?? MANAGER_DAILY_SETTLEMENT_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerAccountingDailySettlementNotFoundException extends HttpException {
  readonly errorCode = MANAGER_DAILY_SETTLEMENT_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_DAILY_SETTLEMENT_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_DAILY_SETTLEMENT_ERRORS.NOT_FOUND.errorCode,
        messageKey: MANAGER_DAILY_SETTLEMENT_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? MANAGER_DAILY_SETTLEMENT_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAccountingDailySettlementConflictException extends HttpException {
  readonly errorCode: string;

  constructor(alreadyApproved = false, detail?: string) {
    const spec = alreadyApproved
      ? MANAGER_DAILY_SETTLEMENT_ERRORS.ALREADY_APPROVED
      : MANAGER_DAILY_SETTLEMENT_ERRORS.CONFLICT;
    super(
      {
        error: spec.error,
        errorCode: spec.errorCode,
        messageKey: spec.messageKey,
        message: detail ?? spec.messageKey,
      },
      HttpStatus.CONFLICT,
    );
    this.errorCode = spec.errorCode;
  }
}

export class ManagerAccountingDailySettlementDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_DAILY_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_DAILY_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_DAILY_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: MANAGER_DAILY_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: MANAGER_DAILY_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAccountingDailySettlementTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_DAILY_SETTLEMENT_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_DAILY_SETTLEMENT_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_DAILY_SETTLEMENT_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: MANAGER_DAILY_SETTLEMENT_ERRORS.TRANSACTION_FAILED.messageKey,
        message: MANAGER_DAILY_SETTLEMENT_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
