// RESPONSIBILITY: Typed exceptions with messageKey and optional validationErrors for staff attendance, roster & leaves.
// FLOW: service | repositories -> admin-staff-attendance.exceptions.ts -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_STAFF_ATTENDANCE_ERRORS } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';

export class AdminStaffAttendanceValidationException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminStaffAttendanceUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_STAFF_ATTENDANCE_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_STAFF_ATTENDANCE_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_STAFF_ATTENDANCE_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminStaffAttendanceNotFoundException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminStaffAttendanceDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminStaffAttendanceTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class AdminStaffAttendanceConflictException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_STAFF_ATTENDANCE_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.CONFLICT.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_STAFF_ATTENDANCE_ERRORS.CONFLICT.messageKey,
        message: detail ?? 'Leave request has already been decided',
      },
      HttpStatus.CONFLICT,
    );
  }
}
