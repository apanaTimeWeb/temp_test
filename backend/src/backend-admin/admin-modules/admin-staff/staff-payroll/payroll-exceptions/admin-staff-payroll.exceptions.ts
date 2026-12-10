// RESPONSIBILITY: Typed exceptions for staff payroll.
// FLOW: AdminStaffPayrollRepository | AdminStaffPayrollService -> AdminStaffPayrollValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_STAFF_PAYROLL_ERRORS } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';

export class AdminStaffPayrollValidationException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminStaffPayrollNotFoundException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminStaffPayrollConflictException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.errorCode,
        message: detail ?? ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminStaffPayrollDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminStaffPayrollTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
