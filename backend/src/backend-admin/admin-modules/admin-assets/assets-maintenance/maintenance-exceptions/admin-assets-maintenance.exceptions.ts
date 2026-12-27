// RESPONSIBILITY: Typed HTTP exceptions with messageKey and field errors for admin assets maintenance viewer.
// FLOW: services -> admin-assets-maintenance.exceptions.ts -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ASSETS_MAINTENANCE_ERRORS } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-constants/admin-assets-maintenance.constants.js';

export interface AdminAssetsMaintenanceFieldError {
  readonly field: string;
  readonly message: string;
}

export class AdminAssetsMaintenanceValidationException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.messageKey;

  constructor(detail?: string, validationErrors?: AdminAssetsMaintenanceFieldError[]) {
    super(
      {
        error: ADMIN_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAssetsMaintenanceDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminAssetsMaintenanceQueryFailedException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_MAINTENANCE_ERRORS.QUERY_FAILED.errorCode;
  readonly messageKey = ADMIN_ASSETS_MAINTENANCE_ERRORS.QUERY_FAILED.messageKey;

  constructor() {
    super(
      {
        error: ADMIN_ASSETS_MAINTENANCE_ERRORS.QUERY_FAILED.error,
        errorCode: ADMIN_ASSETS_MAINTENANCE_ERRORS.QUERY_FAILED.errorCode,
        messageKey: ADMIN_ASSETS_MAINTENANCE_ERRORS.QUERY_FAILED.messageKey,
        message: ADMIN_ASSETS_MAINTENANCE_ERRORS.QUERY_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
