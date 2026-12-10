// RESPONSIBILITY: Typed exceptions for manager daily attendance.
// FLOW: ManagerAttendanceDailyRepository | ManagerAttendanceDailyService -> ManagerAttendanceDailyValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_ATTENDANCE_DAILY_ERRORS } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';

export class ManagerAttendanceDailyValidationException extends HttpException {
  readonly errorCode = MANAGER_ATTENDANCE_DAILY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ATTENDANCE_DAILY_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_ATTENDANCE_DAILY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_ATTENDANCE_DAILY_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAttendanceDailyNotFoundException extends HttpException {
  readonly errorCode = MANAGER_ATTENDANCE_DAILY_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ATTENDANCE_DAILY_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_ATTENDANCE_DAILY_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_ATTENDANCE_DAILY_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAttendanceDailyDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_ATTENDANCE_DAILY_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ATTENDANCE_DAILY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_ATTENDANCE_DAILY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_ATTENDANCE_DAILY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAttendanceDailyTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_ATTENDANCE_DAILY_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ATTENDANCE_DAILY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_ATTENDANCE_DAILY_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_ATTENDANCE_DAILY_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
