// RESPONSIBILITY: Typed HTTP exceptions for admin settings profile (Rule 6, Rule 64).
// FLOW: AdminSettingsProfileService | AdminSettingsProfileWriteRepository -> admin-settings-profile.exceptions.ts -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SETTINGS_PROFILE_ERRORS } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';

export class AdminSettingsProfileValidationException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, validationErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors, fieldErrors: validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminSettingsProfileUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_PROFILE_ERRORS.UNAUTHORIZED.errorCode;

  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_PROFILE_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_SETTINGS_PROFILE_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_SETTINGS_PROFILE_ERRORS.UNAUTHORIZED.messageKey,
        message: ADMIN_SETTINGS_PROFILE_ERRORS.UNAUTHORIZED.errorCode,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminSettingsProfileNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_PROFILE_ERRORS.NOT_FOUND.errorCode;

  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_PROFILE_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_SETTINGS_PROFILE_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_SETTINGS_PROFILE_ERRORS.NOT_FOUND.messageKey,
        message: ADMIN_SETTINGS_PROFILE_ERRORS.NOT_FOUND.errorCode,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminSettingsProfileConflictException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_PROFILE_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SETTINGS_PROFILE_ERRORS.CONFLICT.error,
        errorCode: ADMIN_SETTINGS_PROFILE_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_SETTINGS_PROFILE_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_SETTINGS_PROFILE_ERRORS.CONFLICT.errorCode,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminSettingsProfileDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_PROFILE_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_PROFILE_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_SETTINGS_PROFILE_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_SETTINGS_PROFILE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_SETTINGS_PROFILE_ERRORS.DATABASE_UNAVAILABLE.errorCode,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminSettingsProfileTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_PROFILE_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_PROFILE_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_SETTINGS_PROFILE_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_SETTINGS_PROFILE_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_SETTINGS_PROFILE_ERRORS.TRANSACTION_FAILED.errorCode,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
