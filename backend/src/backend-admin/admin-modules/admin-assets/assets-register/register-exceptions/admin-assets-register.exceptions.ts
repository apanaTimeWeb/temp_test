// RESPONSIBILITY: Typed exceptions for assets register.
// FLOW: AdminAssetsRegisterRepository | AdminAssetsRegisterRepositoryBase | AdminAssetsRegisterService -> AdminAssetsRegisterValidationException -> HTTP error mapping

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ASSETS_REGISTER_ERRORS } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';

export class AdminAssetsRegisterValidationException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.messageKey,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAssetsRegisterNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.errorCode,
        message: ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminAssetsRegisterConflictException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.errorCode;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.errorCode,
        message: detail ?? ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminAssetsRegisterDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminAssetsRegisterTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.errorCode;
  constructor() {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.errorCode,
        message: ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
