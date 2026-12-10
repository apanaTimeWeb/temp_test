// RESPONSIBILITY: Typed exceptions for member blacklist.
// FLOW: AdminMembersBlacklistService -> AdminMembersBlacklistValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_BLACKLIST_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-blacklist/blacklist-constants/admin-members-blacklist.constants.js';

export class AdminMembersBlacklistValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_MEMBERS_BLACKLIST_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_MEMBERS_BLACKLIST_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_MEMBERS_BLACKLIST_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminMembersBlacklistNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_BLACKLIST_ERRORS.NOT_FOUND.error, errorCode: ADMIN_MEMBERS_BLACKLIST_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.MEMBERS_BLACKLIST.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminMembersBlacklistDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_BLACKLIST_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_MEMBERS_BLACKLIST_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.MEMBERS_BLACKLIST.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminMembersBlacklistTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_BLACKLIST_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_BLACKLIST_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_MEMBERS_BLACKLIST_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.MEMBERS_BLACKLIST.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
