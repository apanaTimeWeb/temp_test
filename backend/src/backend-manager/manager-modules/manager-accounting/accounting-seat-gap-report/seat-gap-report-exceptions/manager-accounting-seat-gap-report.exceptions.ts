// RESPONSIBILITY: Typed exceptions for manager seat gap revenue report.
// FLOW: ManagerAccountingSeatGapReportService -> ManagerAccountingSeatGapValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_SEAT_GAP_ERRORS } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';

export class ManagerAccountingSeatGapValidationException extends HttpException {
  readonly errorCode = MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAccountingSeatGapNotFoundException extends HttpException {
  readonly errorCode = MANAGER_SEAT_GAP_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEAT_GAP_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_SEAT_GAP_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_SEAT_GAP_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAccountingSeatGapDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAccountingSeatGapTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_SEAT_GAP_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SEAT_GAP_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_SEAT_GAP_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_SEAT_GAP_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
