// RESPONSIBILITY: Typed HTTP exceptions with structured errorCode for public auth sign-in.
// FLOW: PublicAuthSignInService -> PublicAuthSignInExceptions -> Global ExceptionFilter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { PUBLIC_AUTH_SIGN_IN_ERRORS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';

/**
 * Thrown when the sign-in request payload fails DTO schema/class-validator validation.
 */
export class PublicAuthSignInValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.errorCode;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.errorCode,
        message: detail ?? PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.messageKey,
        ...(fieldErrors ? { fieldErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/**
 * Thrown when email lookup fails or scrypt password verification does not match.
 */
export class PublicAuthSignInInvalidCredentialsException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.INVALID_CREDENTIALS.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.INVALID_CREDENTIALS.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.INVALID_CREDENTIALS.errorCode,
        message: 'AUTH.INVALID_CREDENTIALS',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/**
 * Thrown when consecutive failed login attempts exceed the lockout threshold (Rule 54).
 */
export class PublicAuthSignInAccountLockedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_LOCKED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_LOCKED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_LOCKED.errorCode,
        message: 'AUTH.ACCOUNT_LOCKED',
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

/**
 * Thrown when an authenticated user account is not in ACTIVE status.
 */
export class PublicAuthSignInAccountInactiveException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_INACTIVE.errorCode;

  constructor(status: string) {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_INACTIVE.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_INACTIVE.errorCode,
        message: `AUTH.ACCOUNT_${status.toUpperCase()}`,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

/**
 * Thrown when the user does not hold an active assignment for the requested workspace role.
 */
export class PublicAuthSignInRoleNotAssignedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.ROLE_NOT_ASSIGNED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.ROLE_NOT_ASSIGNED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.ROLE_NOT_ASSIGNED.errorCode,
        message: 'AUTH.ROLE_NOT_ASSIGNED',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

/**
 * Thrown when the master PostgreSQL DataSource is uninitialized or unreachable.
 */
export class PublicAuthSignInDatabaseUnavailableException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.DATABASE_UNAVAILABLE.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        message: 'AUTH.DATABASE_UNAVAILABLE',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

/**
 * Thrown when an Idempotency-Key is reused with a different sign-in request payload.
 */
export class PublicAuthSignInIdempotencyConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        message: 'AUTH.IDEMPOTENCY_CONFLICT',
      },
      HttpStatus.CONFLICT,
    );
  }
}

/**
 * Thrown when the sign-in database transaction fails unexpectedly.
 */
export class PublicAuthSignInTransactionFailedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.TRANSACTION_FAILED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.TRANSACTION_FAILED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.TRANSACTION_FAILED.errorCode,
        message: 'AUTH.SIGN_IN_TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

/**
 * Thrown when a refresh token is malformed, unsigned, or bound to a missing session.
 */
export class PublicAuthSignInRefreshTokenInvalidException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_INVALID.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_INVALID.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_INVALID.errorCode,
        message: 'AUTH.REFRESH_TOKEN_INVALID',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/**
 * Thrown when the refresh token or underlying persistent session has expired.
 */
export class PublicAuthSignInRefreshTokenExpiredException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_EXPIRED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_EXPIRED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_EXPIRED.errorCode,
        message: 'AUTH.REFRESH_TOKEN_EXPIRED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/**
 * Thrown when the underlying user session has already been revoked.
 */
export class PublicAuthSignInRefreshTokenRevokedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REVOKED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REVOKED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REVOKED.errorCode,
        message: 'AUTH.REFRESH_TOKEN_REVOKED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/**
 * Thrown when an already-rotated refresh token is replayed; triggers immediate session revocation.
 */
export class PublicAuthSignInRefreshTokenReusedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REUSED.errorCode;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REUSED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REUSED.errorCode,
        message: 'AUTH.REFRESH_TOKEN_REUSED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}
