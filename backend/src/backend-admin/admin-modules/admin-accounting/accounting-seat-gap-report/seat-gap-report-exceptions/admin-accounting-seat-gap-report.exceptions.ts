// RESPONSIBILITY: Typed HTTP exceptions with structured errorCode and i18n messageKey for seat gap reports (Rule 6, Rule 64, Rule 107).
// FLOW: AdminAccountingSeatGapReportService -> typed exception -> global exception filter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ACCOUNTING_SEAT_GAP_ERRORS } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';

export class AdminAccountingSeatGapValidationException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.messageKey;

  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.defaultMessage,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAccountingSeatGapInvalidDateRangeException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.INVALID_DATE_RANGE.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.INVALID_DATE_RANGE.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.INVALID_DATE_RANGE.error,
        errorCode: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.INVALID_DATE_RANGE.errorCode,
        messageKey: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.INVALID_DATE_RANGE.messageKey,
        message: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.INVALID_DATE_RANGE.defaultMessage,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAccountingSeatGapDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.defaultMessage,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminAccountingSeatGapTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.defaultMessage,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
