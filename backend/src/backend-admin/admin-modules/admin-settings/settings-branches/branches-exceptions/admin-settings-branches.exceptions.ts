// RESPONSIBILITY: Typed exceptions for admin branch settings (Rule 6, Rule 64).
// FLOW: AdminSettingsBranchesService -> AdminSettingsBranchesValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_SETTINGS_BRANCHES_ERRORS } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-constants/admin-settings-branches.constants.js';

export class AdminSettingsBranchesValidationException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_SETTINGS_BRANCHES_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminSettingsBranchesNotFoundException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.error, errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.SETTINGS_BRANCHES.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminSettingsBranchesDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.SETTINGS_BRANCHES.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminSettingsBranchesTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_SETTINGS_BRANCHES_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.SETTINGS_BRANCHES.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
