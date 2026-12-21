// RESPONSIBILITY: Typed HTTP exceptions for password reset (Rule 6, Rule 64, Rule 98).
// FLOW: PublicAuthPasswordResetService -> Exceptions -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { PUBLIC_AUTH_PASSWORD_RESET_ERRORS } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-constants/public-auth-password-reset.constants.js';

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

/** Raised when reset DTO or idempotency headers fail validation (400). */
export class PublicAuthPasswordResetValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    const validationErrors = toValidationErrors(fieldErrors);
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? 'AUTH.VALIDATION_FAILED',
        ...(fieldErrors ? { fieldErrors } : {}),
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Raised when OTP digest is invalid, expired, consumed, or revoked (401). */
export class PublicAuthPasswordResetOtpInvalidException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_INVALID_OR_EXPIRED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_INVALID_OR_EXPIRED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_INVALID_OR_EXPIRED.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_INVALID_OR_EXPIRED.messageKey,
        message: 'AUTH.OTP_INVALID_OR_EXPIRED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Raised when OTP verification attempts have reached `max_attempts` (401). */
export class PublicAuthPasswordResetOtpAttemptsExceededException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_ATTEMPTS_EXCEEDED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_ATTEMPTS_EXCEEDED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_ATTEMPTS_EXCEEDED.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_ATTEMPTS_EXCEEDED.messageKey,
        message: 'AUTH.OTP_ATTEMPTS_EXCEEDED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Raised when MASTER_DB DataSource is missing or uninitialized (503). */
export class PublicAuthPasswordResetDatabaseUnavailableException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: 'AUTH.DATABASE_UNAVAILABLE',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

/** Raised when an Idempotency-Key is reused with a different reset payload (409). */
export class PublicAuthPasswordResetIdempotencyConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.IDEMPOTENCY_CONFLICT.messageKey,
        message: 'AUTH.IDEMPOTENCY_CONFLICT',
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Raised when the password reset database transaction fails unexpectedly (500). */
export class PublicAuthPasswordResetTransactionFailedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.TRANSACTION_FAILED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.TRANSACTION_FAILED.messageKey,
        message: 'AUTH.PASSWORD_RESET_TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
