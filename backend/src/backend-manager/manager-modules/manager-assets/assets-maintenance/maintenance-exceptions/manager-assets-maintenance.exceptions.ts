// RESPONSIBILITY: Typed HTTP exceptions with Rule 64 errorCode and i18n messageKey for manager asset maintenance logs (Rules 6, 107).
// FLOW: ManagerAssetsMaintenanceRepository | Service -> typed HttpException -> CoreApiExceptionFilter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_ASSETS_MAINTENANCE_ERRORS } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';

export class ManagerAssetsMaintenanceValidationException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? MANAGER_ASSETS_MAINTENANCE_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAssetsMaintenanceForbiddenException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_MAINTENANCE_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ASSETS_MAINTENANCE_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_ASSETS_MAINTENANCE_ERRORS.FORBIDDEN.errorCode,
        messageKey: MANAGER_ASSETS_MAINTENANCE_ERRORS.FORBIDDEN.messageKey,
        message: detail ?? MANAGER_ASSETS_MAINTENANCE_ERRORS.FORBIDDEN.messageKey,
      },
      HttpStatus.FORBIDDEN,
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
        messageKey: MANAGER_ASSETS_MAINTENANCE_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? MANAGER_ASSETS_MAINTENANCE_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAssetsMaintenanceConflictException extends HttpException {
  readonly errorCode: string;

  constructor(kind: 'ALREADY_COMPLETED' | 'ASSET_TERMINAL' | 'CONFLICT' = 'CONFLICT', detail?: string) {
    const spec = MANAGER_ASSETS_MAINTENANCE_ERRORS[kind];
    super(
      {
        error: spec.error,
        errorCode: spec.errorCode,
        messageKey: spec.messageKey,
        message: detail ?? spec.messageKey,
      },
      HttpStatus.CONFLICT,
    );
    this.errorCode = spec.errorCode;
  }
}

export class ManagerAssetsMaintenanceDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: MANAGER_ASSETS_MAINTENANCE_ERRORS.DATABASE_UNAVAILABLE.messageKey,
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
        messageKey: MANAGER_ASSETS_MAINTENANCE_ERRORS.TRANSACTION_FAILED.messageKey,
        message: MANAGER_ASSETS_MAINTENANCE_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
