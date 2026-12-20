// RESPONSIBILITY: Typed HTTP exceptions for shifts gap analytics (Rule 6, Rule 64).
// FLOW: AdminShiftsGapService -> admin-shifts-gap.exceptions.ts

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SHIFTS_GAP_ERRORS } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-constants/admin-shifts-gap.constants.js';

export class AdminShiftsGapValidationException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors, fieldErrors: validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminShiftsGapDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SHIFTS_GAP_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_SHIFTS_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_SHIFTS_GAP_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_SHIFTS_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminShiftsGapQueryFailedException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_GAP_ERRORS.QUERY_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SHIFTS_GAP_ERRORS.QUERY_FAILED.error,
        errorCode: ADMIN_SHIFTS_GAP_ERRORS.QUERY_FAILED.errorCode,
        messageKey: ADMIN_SHIFTS_GAP_ERRORS.QUERY_FAILED.messageKey,
        message: ADMIN_SHIFTS_GAP_ERRORS.QUERY_FAILED.errorCode,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
