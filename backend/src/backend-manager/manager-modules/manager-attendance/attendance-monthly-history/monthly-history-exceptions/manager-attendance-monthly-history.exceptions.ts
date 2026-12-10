// RESPONSIBILITY: Typed exceptions for manager monthly attendance history.
// FLOW: ManagerAttendanceMonthlyHistoryService -> ManagerAttendanceMonthlyHistoryValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_MONTHLY_HISTORY_ERRORS } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';

export class ManagerAttendanceMonthlyHistoryValidationException extends HttpException {
  readonly errorCode = MANAGER_MONTHLY_HISTORY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MONTHLY_HISTORY_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_MONTHLY_HISTORY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_MONTHLY_HISTORY_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAttendanceMonthlyHistoryNotFoundException extends HttpException {
  readonly errorCode = MANAGER_MONTHLY_HISTORY_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MONTHLY_HISTORY_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_MONTHLY_HISTORY_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_MONTHLY_HISTORY_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAttendanceMonthlyHistoryDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_MONTHLY_HISTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MONTHLY_HISTORY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_MONTHLY_HISTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_MONTHLY_HISTORY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAttendanceMonthlyHistoryTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_MONTHLY_HISTORY_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MONTHLY_HISTORY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_MONTHLY_HISTORY_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_MONTHLY_HISTORY_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
