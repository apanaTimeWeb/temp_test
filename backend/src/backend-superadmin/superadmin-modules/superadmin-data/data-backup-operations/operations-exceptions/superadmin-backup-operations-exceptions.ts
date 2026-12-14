// RESPONSIBILITY: Typed HTTP exceptions for backup-operations so DB or validation failures never silently degrade.
// FLOW: Service / Repository -> SuperadminBackupOperations*Exception -> NestJS global exception filter

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPERADMIN_BACKUP_OPERATIONS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

/**
 * Thrown when the caller lacks required superadmin backup permissions.
 */
export class SuperadminBackupOperationsForbiddenException extends HttpException {
  constructor(message = 'Missing required permission for backup operations') {
    super({ errorCode: SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN, message }, HttpStatus.FORBIDDEN);
  }
}

/**
 * Thrown when backup trigger or schedule parameters fail validation.
 */
export class SuperadminBackupOperationsValidationException extends HttpException {
  constructor(message = 'Invalid backup operation parameters') {
    super({ errorCode: SUPERADMIN_BACKUP_OPERATIONS_ERRORS.VALIDATION, message }, HttpStatus.BAD_REQUEST);
  }
}

/**
 * Thrown when a requested backup schedule or operation record is not found.
 */
export class SuperadminBackupOperationsNotFoundException extends HttpException {
  constructor(resourceId: string) {
    super(
      {
        errorCode: SUPERADMIN_BACKUP_OPERATIONS_ERRORS.NOT_FOUND,
        message: `${SUPERADMIN_BACKUP_OPERATIONS_ERRORS.NOT_FOUND}:${resourceId}`,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

/**
 * Thrown when PostgreSQL persistence is unavailable or fails.
 */
export class SuperadminBackupOperationsInternalException extends HttpException {
  constructor(message = 'Failed to persist or query backup operations in PostgreSQL') {
    super({ errorCode: SUPERADMIN_BACKUP_OPERATIONS_ERRORS.INTERNAL, message }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
