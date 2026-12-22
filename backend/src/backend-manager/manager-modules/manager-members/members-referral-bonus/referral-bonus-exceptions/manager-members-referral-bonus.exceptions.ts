// RESPONSIBILITY: Typed NestJS HTTP exceptions with dotted Rule 64 error codes for referral bonus.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS } from '@/backend-manager/manager-modules/manager-members/members-referral-bonus/referral-bonus-constants/manager-members-referral-bonus.constants.js';

export class ManagerMembersReferralBonusValidationException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerMembersReferralBonusForbiddenException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerMembersReferralBonusConflictException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.CONFLICT.error,
        errorCode: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerMembersReferralBonusNotFoundException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerMembersReferralBonusDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerMembersReferralBonusTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
