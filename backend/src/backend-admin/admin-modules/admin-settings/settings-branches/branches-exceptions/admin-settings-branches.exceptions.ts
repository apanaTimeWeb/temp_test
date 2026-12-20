// RESPONSIBILITY: Typed exceptions with messageKey and validationErrors for admin branch settings.
// FLOW: AdminSettingsBranchesService | repositories -> typed exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SETTINGS_BRANCHES_ERRORS } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';

export interface BranchSettingValidationErrorItem {
  readonly field: string;
  readonly message: string;
}

export class AdminSettingsBranchesValidationException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: BranchSettingValidationErrorItem[]) {
    super(
      {
        error: ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminSettingsBranchesUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_SETTINGS_BRANCHES_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SETTINGS_BRANCHES_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_SETTINGS_BRANCHES_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_SETTINGS_BRANCHES_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminSettingsBranchesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminSettingsBranchesConflictException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_SETTINGS_BRANCHES_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_SETTINGS_BRANCHES_ERRORS.CONFLICT.error,
        errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_SETTINGS_BRANCHES_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_SETTINGS_BRANCHES_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminSettingsBranchesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminSettingsBranchesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
