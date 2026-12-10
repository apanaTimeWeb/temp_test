// RESPONSIBILITY: Typed exceptions for manager membership renewals.
// FLOW: ManagerFinanceRenewalsRepository | ManagerFinanceRenewalsService -> ManagerFinanceRenewalsValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_RENEWALS_ERRORS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';

export class ManagerFinanceRenewalsValidationException extends HttpException {
  readonly errorCode = MANAGER_RENEWALS_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_RENEWALS_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_RENEWALS_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_RENEWALS_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerFinanceRenewalsNotFoundException extends HttpException {
  readonly errorCode = MANAGER_RENEWALS_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_RENEWALS_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_RENEWALS_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_RENEWALS_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerFinanceRenewalsDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_RENEWALS_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_RENEWALS_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_RENEWALS_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_RENEWALS_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerFinanceRenewalsTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_RENEWALS_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_RENEWALS_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_RENEWALS_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_RENEWALS_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
