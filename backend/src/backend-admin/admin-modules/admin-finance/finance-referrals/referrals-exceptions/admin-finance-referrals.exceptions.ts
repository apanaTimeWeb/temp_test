// RESPONSIBILITY: Typed exceptions with errorCode, messageKey, and validationErrors for finance referrals.
// FLOW: service | repositories -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_REFERRALS_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';

import type { ReferralValidationError } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-types/admin-finance-referrals.types.js';

export class AdminFinanceReferralsUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_FINANCE_REFERRALS_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_REFERRALS_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_FINANCE_REFERRALS_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_FINANCE_REFERRALS_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminFinanceReferralsValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: ReferralValidationError[]) {
    super(
      {
        error: ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminFinanceReferralsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminFinanceReferralsConflictException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.error,
        errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminFinanceReferralsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminFinanceReferralsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
