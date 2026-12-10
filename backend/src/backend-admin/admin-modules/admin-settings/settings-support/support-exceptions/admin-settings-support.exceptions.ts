// RESPONSIBILITY: Typed exceptions for admin support tickets (Rule 6, Rule 64).
// FLOW: AdminSettingsSupportService -> AdminSettingsSupportValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SETTINGS_SUPPORT_ERRORS } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-constants/admin-settings-support.constants.js';

export class AdminSettingsSupportValidationException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_SETTINGS_SUPPORT_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminSettingsSupportNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_SUPPORT_ERRORS.NOT_FOUND.error, errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.SETTINGS_SUPPORT.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminSettingsSupportIdempotencyConflictException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_SUPPORT_ERRORS.IDEMPOTENCY_CONFLICT.error, errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.IDEMPOTENCY_CONFLICT.errorCode, message: 'ADMIN.SETTINGS_SUPPORT.IDEMPOTENCY_CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminSettingsSupportDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.SETTINGS_SUPPORT.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminSettingsSupportTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_SUPPORT_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_SUPPORT_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_SETTINGS_SUPPORT_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.SETTINGS_SUPPORT.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
