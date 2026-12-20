// RESPONSIBILITY: Typed HTTP exceptions with dotted errorCodes for manager branch info.
// FLOW: repositories | services | guard helper -> typed HttpException -> HTTP response

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_BRANCH_INFO_ERRORS } from '@/backend-manager/manager-modules/manager-settings/settings-branch-info/branch-info-constants/manager-settings-branch-info.constants.js';

export class ManagerSettingsBranchInfoValidationException extends HttpException {
  readonly errorCode = MANAGER_BRANCH_INFO_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_BRANCH_INFO_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_BRANCH_INFO_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_BRANCH_INFO_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerSettingsBranchInfoForbiddenException extends HttpException {
  readonly errorCode = MANAGER_BRANCH_INFO_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_BRANCH_INFO_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_BRANCH_INFO_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_BRANCH_INFO_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerSettingsBranchInfoConflictException extends HttpException {
  readonly errorCode = MANAGER_BRANCH_INFO_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_BRANCH_INFO_ERRORS.CONFLICT.error,
        errorCode: MANAGER_BRANCH_INFO_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_BRANCH_INFO_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerSettingsBranchInfoNotFoundException extends HttpException {
  readonly errorCode = MANAGER_BRANCH_INFO_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_BRANCH_INFO_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_BRANCH_INFO_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_BRANCH_INFO_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerSettingsBranchInfoDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_BRANCH_INFO_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_BRANCH_INFO_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_BRANCH_INFO_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_BRANCH_INFO_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerSettingsBranchInfoTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_BRANCH_INFO_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_BRANCH_INFO_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_BRANCH_INFO_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_BRANCH_INFO_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
