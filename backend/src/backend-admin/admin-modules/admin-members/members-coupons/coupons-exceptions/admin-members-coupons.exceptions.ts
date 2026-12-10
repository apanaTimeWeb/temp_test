// RESPONSIBILITY: Typed exceptions for member coupons.
// FLOW: AdminMembersCouponsService -> AdminMembersCouponsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_COUPONS_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';

export class AdminMembersCouponsValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_MEMBERS_COUPONS_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_MEMBERS_COUPONS_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_MEMBERS_COUPONS_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminMembersCouponsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_COUPONS_ERRORS.NOT_FOUND.error, errorCode: ADMIN_MEMBERS_COUPONS_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.MEMBERS_COUPONS.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminMembersCouponsConflictException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_COUPONS_ERRORS.CONFLICT.error, errorCode: ADMIN_MEMBERS_COUPONS_ERRORS.CONFLICT.errorCode, message: 'ADMIN.MEMBERS_COUPONS.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminMembersCouponsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_COUPONS_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_MEMBERS_COUPONS_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.MEMBERS_COUPONS.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminMembersCouponsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_COUPONS_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_MEMBERS_COUPONS_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.MEMBERS_COUPONS.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
