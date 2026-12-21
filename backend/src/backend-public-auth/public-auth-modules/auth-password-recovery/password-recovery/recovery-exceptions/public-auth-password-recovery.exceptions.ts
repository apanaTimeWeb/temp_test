// RESPONSIBILITY: Typed HTTP exceptions for password recovery (Rule 6, Rule 64, Rule 98).
// FLOW: PublicAuthPasswordRecoveryService -> Exceptions -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-constants/public-auth-password-recovery.constants.js';

import type { ValidationErrorItem } from '@/core/types/api-response.types.js';

function toValidationErrors(fieldErrors?: Record<string, string[]>): ValidationErrorItem[] | undefined {
  if (!fieldErrors) return undefined;
  const items: ValidationErrorItem[] = [];
  for (const [field, messages] of Object.entries(fieldErrors)) {
    for (const message of messages) {
      if (message.trim().length > 0) items.push({ field, message });
    }
  }
  return items.length > 0 ? items : undefined;
}

/** Raised when recovery DTO or idempotency headers fail validation (400). */
export class PublicAuthPasswordRecoveryValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    const validationErrors = toValidationErrors(fieldErrors);
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? 'AUTH.VALIDATION_FAILED',
        ...(fieldErrors ? { fieldErrors } : {}),
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Raised when MASTER_DB DataSource is missing or uninitialized (503). */
export class PublicAuthPasswordRecoveryDatabaseUnavailableException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: 'AUTH.DATABASE_UNAVAILABLE',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

/** Raised when an Idempotency-Key is reused with a different recovery identity (409). */
export class PublicAuthPasswordRecoveryIdempotencyConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.IDEMPOTENCY_CONFLICT.messageKey,
        message: 'AUTH.IDEMPOTENCY_CONFLICT',
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Raised when the password recovery database transaction fails unexpectedly (500). */
export class PublicAuthPasswordRecoveryTransactionFailedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.TRANSACTION_FAILED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS.TRANSACTION_FAILED.messageKey,
        message: 'AUTH.PASSWORD_RECOVERY_TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
