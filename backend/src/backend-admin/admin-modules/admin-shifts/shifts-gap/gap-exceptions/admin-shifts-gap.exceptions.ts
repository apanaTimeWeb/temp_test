// RESPONSIBILITY: Typed exceptions for shifts gap analytics.
// FLOW: AdminShiftsGapService -> AdminShiftsGapValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SHIFTS_GAP_ERRORS } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-constants/admin-shifts-gap.constants.js';

export class AdminShiftsGapValidationException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_SHIFTS_GAP_ERRORS.VALIDATION_FAILED.messageKey }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminShiftsGapDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_SHIFTS_GAP_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_SHIFTS_GAP_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.SHIFTS_GAP.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminShiftsGapQueryFailedException extends HttpException {
  readonly errorCode = ADMIN_SHIFTS_GAP_ERRORS.QUERY_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_SHIFTS_GAP_ERRORS.QUERY_FAILED.error, errorCode: ADMIN_SHIFTS_GAP_ERRORS.QUERY_FAILED.errorCode, message: 'ADMIN.SHIFTS_GAP.QUERY_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
