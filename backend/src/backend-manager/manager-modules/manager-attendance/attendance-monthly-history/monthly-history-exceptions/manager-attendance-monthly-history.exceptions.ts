// RESPONSIBILITY: Typed HTTP exceptions for manager monthly attendance history (Rule 64).
// FLOW: service -> ManagerAttendanceMonthlyHistory*Exception -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_MONTHLY_HISTORY_ERRORS } from '@/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-constants/manager-attendance-monthly-history.constants.js';

export class ManagerAttendanceMonthlyHistoryValidationException extends HttpException {
  readonly errorCode = MANAGER_MONTHLY_HISTORY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MONTHLY_HISTORY_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_MONTHLY_HISTORY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_MONTHLY_HISTORY_ERRORS.VALIDATION_FAILED.message,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAttendanceMonthlyHistoryForbiddenException extends HttpException {
  readonly errorCode = MANAGER_MONTHLY_HISTORY_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MONTHLY_HISTORY_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_MONTHLY_HISTORY_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_MONTHLY_HISTORY_ERRORS.FORBIDDEN.message,
      },
      HttpStatus.FORBIDDEN,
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
        message: detail ?? MANAGER_MONTHLY_HISTORY_ERRORS.NOT_FOUND.message,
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
        message: MANAGER_MONTHLY_HISTORY_ERRORS.DATABASE_UNAVAILABLE.message,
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
        message: MANAGER_MONTHLY_HISTORY_ERRORS.TRANSACTION_FAILED.message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
