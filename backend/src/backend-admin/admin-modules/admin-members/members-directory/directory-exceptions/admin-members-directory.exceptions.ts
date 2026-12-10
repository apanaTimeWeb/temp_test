// RESPONSIBILITY: Typed exceptions for member directory.
// FLOW: AdminMembersDirectoryService -> AdminMembersDirectoryValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_MEMBERS_DIRECTORY_ERRORS } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants.js';

export class AdminMembersDirectoryValidationException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super({ error: ADMIN_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.error, errorCode: ADMIN_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.errorCode, message: detail ?? ADMIN_MEMBERS_DIRECTORY_ERRORS.VALIDATION_FAILED.messageKey, ...(fieldErrors ? { fieldErrors } : {}) }, HttpStatus.BAD_REQUEST);
  }
}

export class AdminMembersDirectoryNotFoundException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND.error, errorCode: ADMIN_MEMBERS_DIRECTORY_ERRORS.NOT_FOUND.errorCode, message: 'ADMIN.MEMBERS_DIRECTORY.NOT_FOUND' }, HttpStatus.NOT_FOUND);
  }
}

export class AdminMembersDirectoryConflictException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.CONFLICT.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_DIRECTORY_ERRORS.CONFLICT.error, errorCode: ADMIN_MEMBERS_DIRECTORY_ERRORS.CONFLICT.errorCode, message: 'ADMIN.MEMBERS_DIRECTORY.CONFLICT' }, HttpStatus.CONFLICT);
  }
}

export class AdminMembersDirectoryDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.error, errorCode: ADMIN_MEMBERS_DIRECTORY_ERRORS.DATABASE_UNAVAILABLE.errorCode, message: 'ADMIN.MEMBERS_DIRECTORY.DATABASE_UNAVAILABLE' }, HttpStatus.SERVICE_UNAVAILABLE);
  }
}

export class AdminMembersDirectoryTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super({ error: ADMIN_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED.error, errorCode: ADMIN_MEMBERS_DIRECTORY_ERRORS.TRANSACTION_FAILED.errorCode, message: 'ADMIN.MEMBERS_DIRECTORY.TRANSACTION_FAILED' }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
