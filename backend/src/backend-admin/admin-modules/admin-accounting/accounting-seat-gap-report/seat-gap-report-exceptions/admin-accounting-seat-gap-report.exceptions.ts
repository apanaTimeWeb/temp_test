// RESPONSIBILITY: Typed exceptions for seat gap reports.
// FLOW: AdminAccountingSeatGapReportService -> AdminAccountingSeatGapValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ACCOUNTING_SEAT_GAP_ERRORS } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-constants/admin-accounting-seat-gap-report.constants.js';

export class AdminAccountingSeatGapValidationException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAccountingSeatGapDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminAccountingSeatGapTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_ACCOUNTING_SEAT_GAP_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
