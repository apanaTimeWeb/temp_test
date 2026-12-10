// RESPONSIBILITY: Typed exceptions for finance referrals.
// FLOW: AdminFinanceReferralsService -> AdminFinanceReferralsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_FINANCE_REFERRALS_ERRORS } from '@/backend-admin/admin-modules/admin-finance/finance-referrals/referrals-constants/admin-finance-referrals.constants.js';

export class AdminFinanceReferralsValidationException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_FINANCE_REFERRALS_ERRORS.VALIDATION_FAILED.messageKey }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminFinanceReferralsNotFoundException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.error, errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.FINANCE_REFERRALS.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminFinanceReferralsConflictException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super({ error: ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.error, errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.CONFLICT.errorCode, message: detail ?? 'ADMIN.FINANCE_REFERRALS.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminFinanceReferralsDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.FINANCE_REFERRALS.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminFinanceReferralsTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_FINANCE_REFERRALS_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.FINANCE_REFERRALS.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
