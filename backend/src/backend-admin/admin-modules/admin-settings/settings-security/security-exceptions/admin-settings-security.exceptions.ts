// RESPONSIBILITY: Typed HTTP exceptions for admin security settings (Rule 6, Rule 64).
// FLOW: AdminSettingsSecurityService | AdminSettingsSecurityWriteRepository -> admin-settings-security.exceptions.ts

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SETTINGS_SECURITY_ERRORS } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-constants/admin-settings-security.constants.js';

export class AdminSettingsSecurityValidationException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_SETTINGS_SECURITY_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors, fieldErrors: validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminSettingsSecurityUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.UNAUTHORIZED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_SECURITY_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_SETTINGS_SECURITY_ERRORS.UNAUTHORIZED.messageKey,
        message: ADMIN_SETTINGS_SECURITY_ERRORS.UNAUTHORIZED.errorCode,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminSettingsSecurityNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.NOT_FOUND.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SETTINGS_SECURITY_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_SETTINGS_SECURITY_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_SETTINGS_SECURITY_ERRORS.NOT_FOUND.errorCode,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminSettingsSecurityConflictException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SETTINGS_SECURITY_ERRORS.CONFLICT.error,
        errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_SETTINGS_SECURITY_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_SETTINGS_SECURITY_ERRORS.CONFLICT.errorCode,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminSettingsSecurityDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_SECURITY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_SETTINGS_SECURITY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_SETTINGS_SECURITY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminSettingsSecurityTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_SECURITY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_SETTINGS_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_SETTINGS_SECURITY_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_SETTINGS_SECURITY_ERRORS.TRANSACTION_FAILED.errorCode,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
