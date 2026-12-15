// RESPONSIBILITY: Typed exceptions for admin security settings (Rule 6, Rule 64).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecurityValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SETTINGS_SECURITY_ERRORS } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';

export class AdminSettingsSecurityValidationException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminSettingsSecurityNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.NOT_FOUND.errorCode;
  constructor(detail = 'ADMIN.SETTINGS_SECURITY.NOT_FOUND') {
    super({ error: ADMIN_SETTINGS_SECURITY_ERRORS.NOT_FOUND.error, errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.NOT_FOUND.errorCode, message: detail }, HttpStatus.NOT_FOUND);
  }
}

export class AdminSettingsSecurityDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_SECURITY_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.SETTINGS_SECURITY.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminSettingsSecurityTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_SECURITY_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.SETTINGS_SECURITY.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
