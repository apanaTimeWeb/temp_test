// RESPONSIBILITY: Typed exceptions for manager security settings.
// FLOW: ManagerSettingsSecurityService -> ManagerSettingsSecurityValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_SECURITY_ERRORS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';

export class ManagerSettingsSecurityValidationException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_SECURITY_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_SECURITY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_SECURITY_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerSettingsSecurityDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SECURITY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_SECURITY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerSettingsSecurityTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_SECURITY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_SECURITY_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
