// RESPONSIBILITY: Typed HTTP exceptions for admin support tickets (Rule 6, Rule 64).
// FLOW: AdminSettingsSupportService | AdminSettingsSupportWriteRepository -> admin-settings-support.exceptions.ts

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SETTINGS_SUPPORT_ERRORS } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';

export class AdminSettingsSupportValidationException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors, fieldErrors: validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminSettingsSupportUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.UNAUTHORIZED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_SUPPORT_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_SETTINGS_SUPPORT_ERRORS.UNAUTHORIZED.messageKey,
        message: ADMIN_SETTINGS_SUPPORT_ERRORS.UNAUTHORIZED.errorCode,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminSettingsSupportNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_SUPPORT_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_SETTINGS_SUPPORT_ERRORS.NOT_FOUND.messageKey,
        message: ADMIN_SETTINGS_SUPPORT_ERRORS.NOT_FOUND.errorCode,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminSettingsSupportIdempotencyConflictException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SETTINGS_SUPPORT_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        messageKey: ADMIN_SETTINGS_SUPPORT_ERRORS.IDEMPOTENCY_CONFLICT.messageKey,
        message: detail ?? ADMIN_SETTINGS_SUPPORT_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminSettingsSupportDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_SETTINGS_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_SETTINGS_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminSettingsSupportTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_SUPPORT_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_SETTINGS_SUPPORT_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_SETTINGS_SUPPORT_ERRORS.TRANSACTION_FAILED.errorCode,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
