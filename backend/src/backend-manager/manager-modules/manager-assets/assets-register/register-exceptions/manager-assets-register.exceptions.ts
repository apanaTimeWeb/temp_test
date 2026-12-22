// RESPONSIBILITY: Typed HTTP exceptions for manager branch asset register (Rule 64).
// FLOW: repositories | services -> ManagerAssetsRegister*Exception -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { MANAGER_ASSETS_REGISTER_ERRORS } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';

export class ManagerAssetsRegisterValidationException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.error,
        errorCode: MANAGER_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? MANAGER_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.message,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class ManagerAssetsRegisterForbiddenException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_REGISTER_ERRORS.FORBIDDEN.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ASSETS_REGISTER_ERRORS.FORBIDDEN.error,
        errorCode: MANAGER_ASSETS_REGISTER_ERRORS.FORBIDDEN.errorCode,
        message: detail ?? MANAGER_ASSETS_REGISTER_ERRORS.FORBIDDEN.message,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

export class ManagerAssetsRegisterNotFoundException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_REGISTER_ERRORS.NOT_FOUND.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ASSETS_REGISTER_ERRORS.NOT_FOUND.error,
        errorCode: MANAGER_ASSETS_REGISTER_ERRORS.NOT_FOUND.errorCode,
        message: detail ?? MANAGER_ASSETS_REGISTER_ERRORS.NOT_FOUND.message,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class ManagerAssetsRegisterConflictException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_REGISTER_ERRORS.CONFLICT.errorCode;

  constructor(detail?: string) {
    super(
      {
        error: MANAGER_ASSETS_REGISTER_ERRORS.CONFLICT.error,
        errorCode: MANAGER_ASSETS_REGISTER_ERRORS.CONFLICT.errorCode,
        message: detail ?? MANAGER_ASSETS_REGISTER_ERRORS.CONFLICT.message,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class ManagerAssetsRegisterDatabaseUnavailableException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: MANAGER_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: MANAGER_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.message,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class ManagerAssetsRegisterTransactionFailedException extends HttpException {
  readonly errorCode = MANAGER_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: MANAGER_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.error,
        errorCode: MANAGER_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.errorCode,
        message: MANAGER_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.message,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
