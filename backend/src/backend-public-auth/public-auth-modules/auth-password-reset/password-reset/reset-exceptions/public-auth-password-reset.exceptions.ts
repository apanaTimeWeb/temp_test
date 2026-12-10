// RESPONSIBILITY: Typed HTTP exceptions for password reset (Rule 6, Rule 64).
// FLOW: PublicAuthPasswordResetService -> Exceptions -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { PUBLIC_AUTH_PASSWORD_RESET_ERRORS } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-constants/public-auth-password-reset.constants.js';

export class PublicAuthPasswordResetValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? PUBLIC_AUTH_PASSWORD_RESET_ERRORS.VALIDATION_FAILED.messageKey,
        ...(fieldErrors ? { fieldErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

export class PublicAuthPasswordResetOtpInvalidException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_INVALID_OR_EXPIRED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_INVALID_OR_EXPIRED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_INVALID_OR_EXPIRED.errorCode,
        message: 'AUTH.OTP_INVALID_OR_EXPIRED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class PublicAuthPasswordResetOtpAttemptsExceededException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_ATTEMPTS_EXCEEDED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_ATTEMPTS_EXCEEDED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.OTP_ATTEMPTS_EXCEEDED.errorCode,
        message: 'AUTH.OTP_ATTEMPTS_EXCEEDED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

export class PublicAuthPasswordResetDatabaseUnavailableException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: 'AUTH.DATABASE_UNAVAILABLE',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

export class PublicAuthPasswordResetIdempotencyConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        message: 'AUTH.IDEMPOTENCY_CONFLICT',
      },
      HttpStatus.CONFLICT,
    );
  }
}

export class PublicAuthPasswordResetTransactionFailedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_PASSWORD_RESET_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.TRANSACTION_FAILED.error,
        errorCode: PUBLIC_AUTH_PASSWORD_RESET_ERRORS.TRANSACTION_FAILED.errorCode,
        message: 'AUTH.PASSWORD_RESET_TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
