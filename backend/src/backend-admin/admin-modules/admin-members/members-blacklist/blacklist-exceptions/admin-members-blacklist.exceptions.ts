// RESPONSIBILITY: Typed HTTP exceptions for member blacklist with canonical errorCode and messageKey.
// FLOW: AdminMembersBlacklistService -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_BLACKLIST_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';

export class AdminMembersBlacklistValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Array<{ field: string; message: string }>) {
    const spec = ADMIN_MEMBERS_BLACKLIST_ERRORS.VALIDATION_FAILED;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey, ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}) },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminMembersBlacklistUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.UNAUTHORIZED.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_BLACKLIST_ERRORS.UNAUTHORIZED;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.UNAUTHORIZED);
  }
}

export class AdminMembersBlacklistNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.NOT_FOUND.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_BLACKLIST_ERRORS.NOT_FOUND;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.NOT_FOUND);
  }
}

export class AdminMembersBlacklistConflictException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_BLACKLIST_ERRORS.CONFLICT;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.CONFLICT);
  }
}

export class AdminMembersBlacklistDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    const spec = ADMIN_MEMBERS_BLACKLIST_ERRORS.DATABASE_UNAVAILABLE;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminMembersBlacklistTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    const spec = ADMIN_MEMBERS_BLACKLIST_ERRORS.TRANSACTION_FAILED;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
