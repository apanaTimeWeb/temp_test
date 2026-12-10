// RESPONSIBILITY: Typed HTTP exceptions for password recovery (Rule 6, Rule 64).
// FLOW: PublicAuthPasswordRecoveryService -> Exceptions -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-constants/public-auth-password-recovery.constants.js';

export class PublicAuthPasswordRecoveryValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.VALIDATION_FAILED.messageKey,
        ...(fieldErrors ? { fieldErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class PublicAuthPasswordRecoveryDatabaseUnavailableException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: 'AUTH.DATABASE_UNAVAILABLE',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class PublicAuthPasswordRecoveryIdempotencyConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        message: 'AUTH.IDEMPOTENCY_CONFLICT',
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class PublicAuthPasswordRecoveryTransactionFailedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.TRANSACTION_FAILED.errorCode,
        message: 'AUTH.PASSWORD_RECOVERY_TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
