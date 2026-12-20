// RESPONSIBILITY: Typed HTTP exceptions with structured errorCode/messageKey payloads for backup-operations.
// FLOW: Service / Repository -> SuperadminBackupOperations*Exception -> NestJS global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_BACKUP_OPERATIONS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

function errorBody(errorCode: string, messageKey: string, message: string) {
  return { errorCode, messageKey, message };
}

/** Thrown when the caller lacks required superadmin backup permissions. */
export class SuperadminBackupOperationsForbiddenException extends HttpException {
  constructor(message = 'Missing required permission for backup operations') {
    super(errorBody(SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN, 'errors.forbidden', message), HttpStatus.FORBIDDEN);
  }
}

/** Thrown when backup trigger or schedule parameters fail validation. */
export class SuperadminBackupOperationsValidationException extends HttpException {
  constructor(message = 'Invalid backup operation parameters') {
    super(errorBody(SUPERADMIN_BACKUP_OPERATIONS_ERRORS.VALIDATION, 'errors.validationFailed', message), HttpStatus.BAD_REQUEST);
  }
}

/** Thrown when a requested backup schedule or operation record is not found. */
export class SuperadminBackupOperationsNotFoundException extends HttpException {
  constructor(resourceId: string) {
    super(
      errorBody(SUPERADMIN_BACKUP_OPERATIONS_ERRORS.NOT_FOUND, 'errors.notFound', `${SUPERADMIN_BACKUP_OPERATIONS_ERRORS.NOT_FOUND}:${resourceId}`),
      HttpStatus.NOT_FOUND,
    );
  }
}

/** Thrown when a backup operation or schedule write conflicts with existing state. */
export class SuperadminBackupOperationsConflictException extends HttpException {
  constructor(message = SUPERADMIN_BACKUP_OPERATIONS_ERRORS.CONFLICT) {
    super(errorBody(SUPERADMIN_BACKUP_OPERATIONS_ERRORS.CONFLICT, 'errors.conflict', message), HttpStatus.CONFLICT);
  }
}

/** Thrown when PostgreSQL persistence is unavailable or fails. */
export class SuperadminBackupOperationsInternalException extends HttpException {
  constructor(message = 'Failed to persist or query backup operations in PostgreSQL') {
    super(errorBody(SUPERADMIN_BACKUP_OPERATIONS_ERRORS.INTERNAL, 'errors.internalError', message), HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
