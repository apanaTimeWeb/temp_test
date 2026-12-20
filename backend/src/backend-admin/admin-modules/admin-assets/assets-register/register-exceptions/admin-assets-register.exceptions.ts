// RESPONSIBILITY: Typed exceptions with field-level validationErrors and messageKey for assets register.
// FLOW: repositories | services -> admin-assets-register.exceptions.ts -> HTTP error envelope

import { HttpException, HttpStatus } from '@nestjs/common';

import { ADMIN_ASSETS_REGISTER_ERRORS } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';

export interface AdminAssetsRegisterFieldError {
  readonly field: string;
  readonly message: string;
}

export class AdminAssetsRegisterValidationException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.messageKey;
  constructor(detail?: string, validationErrors?: AdminAssetsRegisterFieldError[]) {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? ADMIN_ASSETS_REGISTER_ERRORS.VALIDATION_FAILED.messageKey,
        ...(validationErrors && validationErrors.length > 0 ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class AdminAssetsRegisterUnauthorizedException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.UNAUTHORIZED.errorCode;
  readonly messageKey = ADMIN_ASSETS_REGISTER_ERRORS.UNAUTHORIZED.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.UNAUTHORIZED.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.UNAUTHORIZED.errorCode,
        messageKey: ADMIN_ASSETS_REGISTER_ERRORS.UNAUTHORIZED.messageKey,
        message: detail ?? ADMIN_ASSETS_REGISTER_ERRORS.UNAUTHORIZED.messageKey,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class AdminAssetsRegisterNotFoundException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.errorCode;
  readonly messageKey = ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.errorCode,
        messageKey: ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.messageKey,
        message: detail ?? ADMIN_ASSETS_REGISTER_ERRORS.NOT_FOUND.messageKey,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

export class AdminAssetsRegisterConflictException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.errorCode;
  readonly messageKey = ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.messageKey;
  constructor(detail?: string) {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.errorCode,
        messageKey: ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.messageKey,
        message: detail ?? ADMIN_ASSETS_REGISTER_ERRORS.CONFLICT.messageKey,
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class AdminAssetsRegisterDatabaseUnavailableException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: ADMIN_ASSETS_REGISTER_ERRORS.DATABASE_UNAVAILABLE.messageKey,
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class AdminAssetsRegisterTransactionFailedException extends HttpException {
  readonly errorCode = ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.messageKey;
  constructor() {
    super(
      {
        error: ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.error,
        errorCode: ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.messageKey,
        message: ADMIN_ASSETS_REGISTER_ERRORS.TRANSACTION_FAILED.messageKey,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
