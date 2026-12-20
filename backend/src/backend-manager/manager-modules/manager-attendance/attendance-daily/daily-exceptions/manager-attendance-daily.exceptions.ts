// RESPONSIBILITY: Typed HTTP exceptions for manager daily attendance (Rule 64).
// FLOW: repositories | services -> ManagerAttendanceDaily*Exception -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_ATTENDANCE_DAILY_ERRORS } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';

export class ManagerAttendanceDailyValidationException extends HttpException {
  readonly errorCode = MANAGER_ATTENDANCE_DAILY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ATTENDANCE_DAILY_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_ATTENDANCE_DAILY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_ATTENDANCE_DAILY_ERRORS.VALIDATION_FAILED.message,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAttendanceDailyForbiddenException extends HttpException {
  readonly errorCode = MANAGER_ATTENDANCE_DAILY_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ATTENDANCE_DAILY_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_ATTENDANCE_DAILY_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_ATTENDANCE_DAILY_ERRORS.FORBIDDEN.message,
      },
      HttpStatus.FORBIDDEN,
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
        message: detail ?? MANAGER_ATTENDANCE_DAILY_ERRORS.NOT_FOUND.message,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAttendanceDailyConflictException extends HttpException {
  readonly errorCode = MANAGER_ATTENDANCE_DAILY_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ATTENDANCE_DAILY_ERRORS.CONFLICT.error,
        errorCode: MANAGER_ATTENDANCE_DAILY_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_ATTENDANCE_DAILY_ERRORS.CONFLICT.message,
      },
      HttpStatus.CONFLICT,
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
        message: MANAGER_ATTENDANCE_DAILY_ERRORS.DATABASE_UNAVAILABLE.message,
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
        message: MANAGER_ATTENDANCE_DAILY_ERRORS.TRANSACTION_FAILED.message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
