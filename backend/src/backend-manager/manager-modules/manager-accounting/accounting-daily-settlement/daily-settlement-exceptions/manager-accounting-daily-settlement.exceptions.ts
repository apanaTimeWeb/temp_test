// RESPONSIBILITY: Typed exceptions for manager daily cash settlements.
// FLOW: ManagerAccountingDailySettlementService -> ManagerAccountingDailySettlementValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_DAILY_SETTLEMENT_ERRORS } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';

export class ManagerAccountingDailySettlementValidationException extends HttpException {
  readonly errorCode = MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_DAILY_SETTLEMENT_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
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
        message: detail ?? MANAGER_DAILY_SETTLEMENT_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAccountingDailySettlementDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_DAILY_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_DAILY_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_DAILY_SETTLEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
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
        message: MANAGER_DAILY_SETTLEMENT_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
