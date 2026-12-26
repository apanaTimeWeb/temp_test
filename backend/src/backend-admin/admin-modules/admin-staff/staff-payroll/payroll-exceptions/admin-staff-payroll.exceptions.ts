// RESPONSIBILITY: Typed exceptions with messageKey and optional validationErrors for staff payroll.
// FLOW: service | repositories -> admin-staff-payroll.exceptions.ts -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_STAFF_PAYROLL_ERRORS } from '@/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-constants/admin-staff-payroll.constants.js';

export class AdminStaffPayrollValidationException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_STAFF_PAYROLL_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminStaffPayrollUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_STAFF_PAYROLL_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_STAFF_PAYROLL_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_STAFF_PAYROLL_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminStaffPayrollForbiddenException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.FORBIDDEN.errorCode;
  readonly messageKey = ADMIN_STAFF_PAYROLL_ERRORS.FORBIDDEN.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.FORBIDDEN.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.FORBIDDEN.errorCode,
        messageKey: ADMIN_STAFF_PAYROLL_ERRORS.FORBIDDEN.messageKey,
        message: detail ?? ADMIN_STAFF_PAYROLL_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class AdminStaffPayrollNotFoundException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_STAFF_PAYROLL_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminStaffPayrollConflictException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_STAFF_PAYROLL_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminStaffPayrollDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_STAFF_PAYROLL_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminStaffPayrollTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_STAFF_PAYROLL_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
