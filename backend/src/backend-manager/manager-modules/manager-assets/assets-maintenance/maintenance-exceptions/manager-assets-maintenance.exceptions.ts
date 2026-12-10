// RESPONSIBILITY: Typed exceptions for manager asset maintenance logs.
// FLOW: ManagerAssetsMaintenanceRepository | ManagerAssetsMaintenanceService -> ManagerAssetsMaintenanceValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_ASSETS_MAINTENANCE_ERRORS } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

export class ManagerAssetsMaintenanceValidationException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAssetsMaintenanceNotFoundException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_MAINTENANCE_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ASSETS_MAINTENANCE_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_ASSETS_MAINTENANCE_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_ASSETS_MAINTENANCE_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAssetsMaintenanceDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAssetsMaintenanceTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_MAINTENANCE_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ASSETS_MAINTENANCE_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_ASSETS_MAINTENANCE_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_ASSETS_MAINTENANCE_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
