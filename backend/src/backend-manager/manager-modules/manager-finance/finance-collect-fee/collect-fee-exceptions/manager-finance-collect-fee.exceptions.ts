// RESPONSIBILITY: Typed exceptions for manager fee collection.
// FLOW: ManagerFinanceCollectFeeRepository | ManagerFinanceCollectFeeService -> ManagerFinanceCollectFeeValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_COLLECT_FEE_ERRORS } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';

export class ManagerFinanceCollectFeeValidationException extends HttpException {
  readonly errorCode = MANAGER_COLLECT_FEE_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_COLLECT_FEE_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_COLLECT_FEE_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_COLLECT_FEE_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerFinanceCollectFeeNotFoundException extends HttpException {
  readonly errorCode = MANAGER_COLLECT_FEE_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_COLLECT_FEE_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_COLLECT_FEE_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_COLLECT_FEE_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerFinanceCollectFeeDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_COLLECT_FEE_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_COLLECT_FEE_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_COLLECT_FEE_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_COLLECT_FEE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerFinanceCollectFeeTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_COLLECT_FEE_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_COLLECT_FEE_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_COLLECT_FEE_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_COLLECT_FEE_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
