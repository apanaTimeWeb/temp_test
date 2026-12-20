// RESPONSIBILITY: Typed NestJS HTTP exceptions for manager member trust scores.
// FLOW: repository | service -> typed HTTP exceptions -> global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_TRUST_SCORES_ERRORS } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';

export class ManagerFinanceTrustScoresValidationException extends HttpException {
  readonly errorCode = MANAGER_TRUST_SCORES_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_TRUST_SCORES_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_TRUST_SCORES_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_TRUST_SCORES_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerFinanceTrustScoresForbiddenException extends HttpException {
  readonly errorCode = MANAGER_TRUST_SCORES_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_TRUST_SCORES_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_TRUST_SCORES_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_TRUST_SCORES_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerFinanceTrustScoresNotFoundException extends HttpException {
  readonly errorCode = MANAGER_TRUST_SCORES_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_TRUST_SCORES_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_TRUST_SCORES_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_TRUST_SCORES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerFinanceTrustScoresDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_TRUST_SCORES_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_TRUST_SCORES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_TRUST_SCORES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_TRUST_SCORES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerFinanceTrustScoresTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_TRUST_SCORES_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_TRUST_SCORES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_TRUST_SCORES_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_TRUST_SCORES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
