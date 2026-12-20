// RESPONSIBILITY: Typed HTTP exceptions for manager absentee report (Rule 64).
// FLOW: repositories | services -> ManagerAttendanceAbsenteeReport*Exception -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_ABSENTEE_REPORT_ERRORS } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';

export class ManagerAttendanceAbsenteeReportValidationException extends HttpException {
  readonly errorCode = MANAGER_ABSENTEE_REPORT_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ABSENTEE_REPORT_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_ABSENTEE_REPORT_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_ABSENTEE_REPORT_ERRORS.VALIDATION_FAILED.message,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAttendanceAbsenteeReportForbiddenException extends HttpException {
  readonly errorCode = MANAGER_ABSENTEE_REPORT_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ABSENTEE_REPORT_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_ABSENTEE_REPORT_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_ABSENTEE_REPORT_ERRORS.FORBIDDEN.message,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerAttendanceAbsenteeReportNotFoundException extends HttpException {
  readonly errorCode = MANAGER_ABSENTEE_REPORT_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ABSENTEE_REPORT_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_ABSENTEE_REPORT_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_ABSENTEE_REPORT_ERRORS.NOT_FOUND.message,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAttendanceAbsenteeReportConflictException extends HttpException {
  readonly errorCode = MANAGER_ABSENTEE_REPORT_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ABSENTEE_REPORT_ERRORS.CONFLICT.error,
        errorCode: MANAGER_ABSENTEE_REPORT_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_ABSENTEE_REPORT_ERRORS.CONFLICT.message,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerAttendanceAbsenteeReportDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_ABSENTEE_REPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ABSENTEE_REPORT_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_ABSENTEE_REPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_ABSENTEE_REPORT_ERRORS.DATABASE_UNAVAILABLE.message,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAttendanceAbsenteeReportTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_ABSENTEE_REPORT_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ABSENTEE_REPORT_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_ABSENTEE_REPORT_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_ABSENTEE_REPORT_ERRORS.TRANSACTION_FAILED.message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
