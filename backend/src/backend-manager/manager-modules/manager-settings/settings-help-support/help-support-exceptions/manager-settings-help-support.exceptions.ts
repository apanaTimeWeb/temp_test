// RESPONSIBILITY: Typed HTTP exceptions with dotted errorCodes for manager help & support.
// FLOW: repositories | services | guard helper -> typed HttpException -> HTTP response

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

export class ManagerSettingsHelpSupportForbiddenException extends HttpException {
  readonly errorCode = MANAGER_HELP_SUPPORT_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_HELP_SUPPORT_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_HELP_SUPPORT_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_HELP_SUPPORT_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerSettingsHelpSupportConflictException extends HttpException {
  readonly errorCode = MANAGER_HELP_SUPPORT_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_HELP_SUPPORT_ERRORS.CONFLICT.error,
        errorCode: MANAGER_HELP_SUPPORT_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_HELP_SUPPORT_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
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
