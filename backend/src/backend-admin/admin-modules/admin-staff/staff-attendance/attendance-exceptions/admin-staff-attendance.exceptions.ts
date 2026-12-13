// RESPONSIBILITY: Typed exceptions for staff attendance, roster & leaves.
// FLOW: AdminStaffAttendanceRepository | AdminStaffAttendanceRepositoryBase | AdminStaffAttendanceService -> AdminStaffAttendanceValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_STAFF_ATTENDANCE_ERRORS } from '@/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-constants/admin-staff-attendance.constants.js';

export class AdminStaffAttendanceValidationException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_STAFF_ATTENDANCE_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminStaffAttendanceNotFoundException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_STAFF_ATTENDANCE_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminStaffAttendanceDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_STAFF_ATTENDANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminStaffAttendanceTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_STAFF_ATTENDANCE_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

export class AdminStaffAttendanceConflictException extends HttpException {
  readonly errorCode = 'ADMIN.STAFF_ATTENDANCE.CONFLICT';
  constructor(detail?: string) {
    super(
      {
        error: 'CONFLICT',
        errorCode: 'ADMIN.STAFF_ATTENDANCE.CONFLICT',
        message: detail ?? 'Leave request has already been decided',
      },
      HttpStatus.CONFLICT,
    );
  }
}
