// RESPONSIBILITY: Typed HTTP exceptions for member directory with canonical errorCode and messageKey.
// FLOW: AdminMembersDirectoryService | repositories -> exceptions -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_DIRECTORY_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';

export class AdminMembersDirectoryValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, validationErrors?: Array<{ field: string; message: string }>) {
    const spec = ADMIN_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED;
    super(
      { error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey, ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}) },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminMembersDirectoryUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.UNAUTHORIZED.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_DIRECTORY_ERRORS.UNAUTHORIZED;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.UNAUTHORIZED);
  }
}

export class AdminMembersDirectoryNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.NOT_FOUND);
  }
}

export class AdminMembersDirectoryConflictException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    const spec = ADMIN_MEMBERS_DIRECTORY_ERRORS.CONFLICT;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: detail ?? spec.messageKey }, HttpStatus.CONFLICT);
  }
}

export class AdminMembersDirectoryDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    const spec = ADMIN_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminMembersDirectoryTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    const spec = ADMIN_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED;
    super({ error: spec.error, errorCode: spec.errorCode, messageKey: spec.messageKey, message: spec.messageKey }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
