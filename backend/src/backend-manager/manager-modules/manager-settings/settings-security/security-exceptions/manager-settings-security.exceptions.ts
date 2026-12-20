// RESPONSIBILITY: Typed HTTP exceptions with dotted errorCodes for manager security settings.
// FLOW: repositories | services | guard helper -> typed HttpException -> HTTP response

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_SECURITY_ERRORS } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-constants/manager-settings-security.constants.js';

export class ManagerSettingsSecurityValidationException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super({ error: MANAGER_SECURITY_ERRORS.VALIDATION_FAILED.error, errorCode: MANAGER_SECURITY_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? MANAGER_SECURITY_ERRORS.VALIDATION_FAILED.messageKey }, HttpStatus.BAD_REQUEST);
  }
}

export class ManagerSettingsSecurityUnauthorizedException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.UNAUTHORIZED.errorCode;

  constructor(detail?: string) {
    super({ error: MANAGER_SECURITY_ERRORS.UNAUTHORIZED.error, errorCode: MANAGER_SECURITY_ERRORS.UNAUTHORIZED.errorCode, message: detail ?? MANAGER_SECURITY_ERRORS.UNAUTHORIZED.messageKey }, HttpStatus.UNAUTHORIZED);
  }
}

export class ManagerSettingsSecurityForbiddenException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super({ error: MANAGER_SECURITY_ERRORS.FORBIDDEN.error, errorCode: MANAGER_SECURITY_ERRORS.FORBIDDEN.errorCode, message: detail ?? MANAGER_SECURITY_ERRORS.FORBIDDEN.messageKey }, HttpStatus.FORBIDDEN);
  }
}

export class ManagerSettingsSecurityNotFoundException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super({ error: MANAGER_SECURITY_ERRORS.NOT_FOUND.error, errorCode: MANAGER_SECURITY_ERRORS.NOT_FOUND.errorCode, message: detail ?? MANAGER_SECURITY_ERRORS.NOT_FOUND.messageKey }, HttpStatus.NOT_FOUND);
  }
}

export class ManagerSettingsSecurityConflictException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super({ error: MANAGER_SECURITY_ERRORS.CONFLICT.error, errorCode: MANAGER_SECURITY_ERRORS.CONFLICT.errorCode, message: detail ?? MANAGER_SECURITY_ERRORS.CONFLICT.messageKey }, HttpStatus.CONFLICT);
  }
}

export class ManagerSettingsSecurityDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super({ error: MANAGER_SECURITY_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: MANAGER_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: MANAGER_SECURITY_ERRORS.DATABASE_UNAVAILABLE.messageKey }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class ManagerSettingsSecurityTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super({ error: MANAGER_SECURITY_ERRORS.TRANSACTION_FAILED.error, errorCode: MANAGER_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode, message: MANAGER_SECURITY_ERRORS.TRANSACTION_FAILED.messageKey }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
