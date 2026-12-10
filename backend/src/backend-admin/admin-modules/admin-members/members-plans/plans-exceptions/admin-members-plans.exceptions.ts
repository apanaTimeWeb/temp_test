// RESPONSIBILITY: Typed exceptions for membership plans.
// FLOW: AdminMembersPlansService -> AdminMembersPlansValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_PLANS_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';

export class AdminMembersPlansValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminMembersPlansNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.error, errorCode: ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.MEMBERS_PLANS.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminMembersPlansConflictException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.error, errorCode: ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.errorCode, message: 'ADMIN.MEMBERS_PLANS.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminMembersPlansDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.MEMBERS_PLANS.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminMembersPlansTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.MEMBERS_PLANS.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
