// RESPONSIBILITY: Typed exceptions with messageKey and validationErrors for membership plans.
// FLOW: AdminMembersPlansService | repositories -> typed exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_PLANS_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-constants/admin-members-plans.constants.js';

export interface PlanValidationErrorItem {
  readonly field: string;
  readonly message: string;
}

export class AdminMembersPlansValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: PlanValidationErrorItem[]) {
    super(
      {
        error: ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_MEMBERS_PLANS_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminMembersPlansUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_MEMBERS_PLANS_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_MEMBERS_PLANS_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_MEMBERS_PLANS_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_MEMBERS_PLANS_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_MEMBERS_PLANS_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminMembersPlansNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_MEMBERS_PLANS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminMembersPlansConflictException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.error,
        errorCode: ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_MEMBERS_PLANS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminMembersPlansDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_MEMBERS_PLANS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminMembersPlansTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_MEMBERS_PLANS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
