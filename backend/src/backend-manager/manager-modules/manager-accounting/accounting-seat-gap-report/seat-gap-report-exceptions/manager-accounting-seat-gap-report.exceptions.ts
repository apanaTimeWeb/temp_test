// RESPONSIBILITY: Typed HTTP exceptions with Rule 64 errorCode and i18n messageKey for manager seat gap report (Rules 6, 107).
// FLOW: ManagerAccountingSeatGapReportRepository | Service -> typed HttpException -> CoreApiExceptionFilter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_SEAT_GAP_ERRORS } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';

export class ManagerAccountingSeatGapValidationException extends HttpException {
  readonly errorCode = MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? MANAGER_SEAT_GAP_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAccountingSeatGapForbiddenException extends HttpException {
  readonly errorCode = MANAGER_SEAT_GAP_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SEAT_GAP_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_SEAT_GAP_ERRORS.FORBIDDEN.errorCode,
        messageKey: MANAGER_SEAT_GAP_ERRORS.FORBIDDEN.messageKey,
        message: detail ?? MANAGER_SEAT_GAP_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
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
        messageKey: MANAGER_SEAT_GAP_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? MANAGER_SEAT_GAP_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAccountingSeatGapConflictException extends HttpException {
  readonly errorCode: string;

  constructor(seatOccupied = false, detail?: string) {
    const spec = seatOccupied ? MANAGER_SEAT_GAP_ERRORS.SEAT_OCCUPIED : MANAGER_SEAT_GAP_ERRORS.CONFLICT;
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

export class ManagerAccountingSeatGapDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: MANAGER_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.messageKey,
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
        messageKey: MANAGER_SEAT_GAP_ERRORS.TRANSACTION_FAILED.messageKey,
        message: MANAGER_SEAT_GAP_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
