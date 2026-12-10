// RESPONSIBILITY: Typed exceptions for manager seats history.
// FLOW: ManagerSeatsHistoryService -> ManagerSeatsHistoryValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_SEATS_HISTORY_ERRORS } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';

export class ManagerSeatsHistoryValidationException extends HttpException {
  readonly errorCode = MANAGER_SEATS_HISTORY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEATS_HISTORY_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_SEATS_HISTORY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_SEATS_HISTORY_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerSeatsHistoryDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_SEATS_HISTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SEATS_HISTORY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_SEATS_HISTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_SEATS_HISTORY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerSeatsHistoryTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_SEATS_HISTORY_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SEATS_HISTORY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_SEATS_HISTORY_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_SEATS_HISTORY_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
