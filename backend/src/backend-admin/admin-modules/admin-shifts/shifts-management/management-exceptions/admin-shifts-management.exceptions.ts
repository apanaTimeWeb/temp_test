// RESPONSIBILITY: Typed HTTP exceptions for admin shifts management (Rule 6, Rule 64).
// FLOW: AdminShiftsManagementService | AdminShiftsManagementWriteRepository -> admin-shifts-management.exceptions.ts

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SHIFTS_MANAGEMENT_ERRORS } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-constants/admin-shifts-management.constants.js';

export class AdminShiftsManagementValidationException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_SHIFTS_MANAGEMENT_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors, fieldErrors: validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminShiftsManagementUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.UNAUTHORIZED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_SHIFTS_MANAGEMENT_ERRORS.UNAUTHORIZED.messageKey,
        message: ADMIN_SHIFTS_MANAGEMENT_ERRORS.UNAUTHORIZED.errorCode,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminShiftsManagementNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_SHIFTS_MANAGEMENT_ERRORS.NOT_FOUND.messageKey,
        message: ADMIN_SHIFTS_MANAGEMENT_ERRORS.NOT_FOUND.errorCode,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminShiftsManagementConflictException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.CONFLICT.error,
        errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_SHIFTS_MANAGEMENT_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_SHIFTS_MANAGEMENT_ERRORS.CONFLICT.errorCode,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminShiftsManagementDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_SHIFTS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_SHIFTS_MANAGEMENT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminShiftsManagementTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SHIFTS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_SHIFTS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_SHIFTS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_SHIFTS_MANAGEMENT_ERRORS.TRANSACTION_FAILED.errorCode,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
