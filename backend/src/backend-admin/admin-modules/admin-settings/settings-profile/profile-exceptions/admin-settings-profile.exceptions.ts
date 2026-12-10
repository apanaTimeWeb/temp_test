// RESPONSIBILITY: Typed HTTP exceptions for admin settings profile (Rule 6, Rule 64).
// FLOW: AdminSettingsProfileService -> AdminSettingsProfileValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SETTINGS_PROFILE_ERRORS } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-constants/admin-settings-profile.constants.js';

export class AdminSettingsProfileValidationException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super(
      {
        error: ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_SETTINGS_PROFILE_ERRORS.VALIDATION_FAILED.messageKey,
        ...(fieldErrors ? { fieldErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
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
        message: 'ADMIN.SETTINGS_PROFILE.NOT_FOUND',
      },
      HttpStatus.NOT_FOUND,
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
        message: 'ADMIN.SETTINGS_PROFILE.DATABASE_UNAVAILABLE',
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
        message: 'ADMIN.SETTINGS_PROFILE.TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
