// RESPONSIBILITY: Typed HTTP exceptions for member coupons with canonical errorCode and messageKey.
// FLOW: AdminMembersCouponsService -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_COUPONS_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';

export class AdminMembersCouponsValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Array<{ field: string; message: string }>) {
    const spec = ADMIN_MEMBERS_COUPONS_ERRORS.VALIDATION_FAILED;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey, ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}) },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminMembersCouponsUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.UNAUTHORIZED.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_COUPONS_ERRORS.UNAUTHORIZED;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.UNAUTHORIZED);
  }
}

export class AdminMembersCouponsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.NOT_FOUND.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_COUPONS_ERRORS.NOT_FOUND;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.NOT_FOUND);
  }
}

export class AdminMembersCouponsConflictException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_COUPONS_ERRORS.CONFLICT;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.CONFLICT);
  }
}

export class AdminMembersCouponsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    const spec = ADMIN_MEMBERS_COUPONS_ERRORS.DATABASE_UNAVAILABLE;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminMembersCouponsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_COUPONS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    const spec = ADMIN_MEMBERS_COUPONS_ERRORS.TRANSACTION_FAILED;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
