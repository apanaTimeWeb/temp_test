// RESPONSIBILITY: Typed exceptions for manager help and support.
// FLOW: ManagerSettingsHelpSupportRepository | ManagerSettingsHelpSupportService -> ManagerSettingsHelpSupportValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_HELP_SUPPORT_ERRORS } from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-constants/manager-settings-help-support.constants.js';

export class ManagerSettingsHelpSupportValidationException extends HttpException {
  readonly errorCode = MANAGER_HELP_SUPPORT_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_HELP_SUPPORT_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_HELP_SUPPORT_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_HELP_SUPPORT_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerSettingsHelpSupportNotFoundException extends HttpException {
  readonly errorCode = MANAGER_HELP_SUPPORT_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_HELP_SUPPORT_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_HELP_SUPPORT_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_HELP_SUPPORT_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerSettingsHelpSupportDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_HELP_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_HELP_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_HELP_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_HELP_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerSettingsHelpSupportTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_HELP_SUPPORT_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_HELP_SUPPORT_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_HELP_SUPPORT_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_HELP_SUPPORT_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
