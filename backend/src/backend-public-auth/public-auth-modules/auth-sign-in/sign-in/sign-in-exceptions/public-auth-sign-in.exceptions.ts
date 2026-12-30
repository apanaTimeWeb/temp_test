// RESPONSIBILITY: Typed HTTP exceptions with structured errorCode and messageKey for public auth sign-in.
// FLOW: PublicAuthSignInService -> PublicAuthSignInExceptions -> Global ExceptionFilter -> ApiFailure

import { HttpException, HttpStatus } from '@nestjs/common';

import { PUBLIC_AUTH_SIGN_IN_ERRORS } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';

export interface SignInValidationErrorItem {
  readonly field: string;
  readonly message: string;
}

function toValidationErrorItems(fieldErrors?: Record<string, string[]>): SignInValidationErrorItem[] | undefined {
  if (!fieldErrors) return undefined;
  const items: SignInValidationErrorItem[] = [];
  for (const [field, messages] of Object.entries(fieldErrors)) {
    for (const message of messages) {
      if (message.trim().length > 0) items.push({ field, message });
    }
  }
  return items.length > 0 ? items : undefined;
}

/** Thrown when the sign-in request payload or headers fail schema/DTO validation. */
export class PublicAuthSignInValidationException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.messageKey;

  constructor(detail?: string, fieldErrors?: Record<string, string[]>) {
    const validationErrors = toValidationErrorItems(fieldErrors);
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.messageKey,
        message: detail ?? PUBLIC_AUTH_SIGN_IN_ERRORS.VALIDATION_FAILED.messageKey,
        ...(fieldErrors ? { fieldErrors } : {}),
        ...(validationErrors ? { validationErrors } : {}),
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when email lookup fails or scrypt password verification does not match. */
export class PublicAuthSignInInvalidCredentialsException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.INVALID_CREDENTIALS.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.INVALID_CREDENTIALS.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.INVALID_CREDENTIALS.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.INVALID_CREDENTIALS.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.INVALID_CREDENTIALS.messageKey,
        message: 'AUTH.INVALID_CREDENTIALS',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when consecutive failed login attempts exceed the lockout threshold (Rule 54). */
export class PublicAuthSignInAccountLockedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_LOCKED.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_LOCKED.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_LOCKED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_LOCKED.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_LOCKED.messageKey,
        message: 'AUTH.ACCOUNT_LOCKED',
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

/** Thrown when an authenticated user account is not in ACTIVE status. */
export class PublicAuthSignInAccountInactiveException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_INACTIVE.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_INACTIVE.messageKey;

  constructor(status: string) {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_INACTIVE.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_INACTIVE.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.ACCOUNT_INACTIVE.messageKey,
        message: `AUTH.ACCOUNT_${status.toUpperCase()}`,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

/** Thrown when the user does not hold an active assignment or tenant library for the requested role. */
export class PublicAuthSignInRoleNotAssignedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.ROLE_NOT_ASSIGNED.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.ROLE_NOT_ASSIGNED.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.ROLE_NOT_ASSIGNED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.ROLE_NOT_ASSIGNED.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.ROLE_NOT_ASSIGNED.messageKey,
        message: 'AUTH.ROLE_NOT_ASSIGNED',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

/** Thrown when the tenant library linked to a non-superadmin sign-in or refresh is inactive, draft, maintenance, or suspended (SEC-03). */
export class PublicAuthSignInLibraryInactiveException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.LIBRARY_INACTIVE.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.LIBRARY_INACTIVE.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.LIBRARY_INACTIVE.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.LIBRARY_INACTIVE.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.LIBRARY_INACTIVE.messageKey,
        message: 'AUTH.LIBRARY_INACTIVE',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

/** Thrown when the client IP address is denied by the tenant's IP allowlist policy. */
export class PublicAuthSignInIpNotAllowedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.IP_NOT_ALLOWED.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.IP_NOT_ALLOWED.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.IP_NOT_ALLOWED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.IP_NOT_ALLOWED.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.IP_NOT_ALLOWED.messageKey,
        message: 'AUTH.IP_NOT_ALLOWED',
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

/** Thrown when the master PostgreSQL DataSource is uninitialized or unreachable. */
export class PublicAuthSignInDatabaseUnavailableException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.DATABASE_UNAVAILABLE.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.DATABASE_UNAVAILABLE.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.DATABASE_UNAVAILABLE.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.DATABASE_UNAVAILABLE.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.DATABASE_UNAVAILABLE.messageKey,
        message: 'AUTH.DATABASE_UNAVAILABLE',
      },
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}

/** Thrown when an Idempotency-Key is reused with a different sign-in or refresh payload. */
export class PublicAuthSignInIdempotencyConflictException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.IDEMPOTENCY_CONFLICT.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.IDEMPOTENCY_CONFLICT.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.IDEMPOTENCY_CONFLICT.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.IDEMPOTENCY_CONFLICT.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.IDEMPOTENCY_CONFLICT.messageKey,
        message: 'AUTH.IDEMPOTENCY_CONFLICT',
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Thrown when the sign-in or refresh database transaction fails unexpectedly. */
export class PublicAuthSignInTransactionFailedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.TRANSACTION_FAILED.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.TRANSACTION_FAILED.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.TRANSACTION_FAILED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.TRANSACTION_FAILED.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.TRANSACTION_FAILED.messageKey,
        message: 'AUTH.SIGN_IN_TRANSACTION_FAILED',
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}

/** Thrown when a refresh token is malformed, unsigned, or bound to a missing session. */
export class PublicAuthSignInRefreshTokenInvalidException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_INVALID.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_INVALID.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_INVALID.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_INVALID.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_INVALID.messageKey,
        message: 'AUTH.REFRESH_TOKEN_INVALID',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when the refresh token or underlying persistent session has expired. */
export class PublicAuthSignInRefreshTokenExpiredException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_EXPIRED.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_EXPIRED.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_EXPIRED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_EXPIRED.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_EXPIRED.messageKey,
        message: 'AUTH.REFRESH_TOKEN_EXPIRED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when the underlying user session has already been revoked. */
export class PublicAuthSignInRefreshTokenRevokedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REVOKED.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REVOKED.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REVOKED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REVOKED.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REVOKED.messageKey,
        message: 'AUTH.REFRESH_TOKEN_REVOKED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when an already-rotated refresh token is replayed; triggers immediate session revocation. */
export class PublicAuthSignInRefreshTokenReusedException extends HttpException {
  readonly errorCode = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REUSED.errorCode;
  readonly messageKey = PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REUSED.messageKey;

  constructor() {
    super(
      {
        error: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REUSED.error,
        errorCode: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REUSED.errorCode,
        messageKey: PUBLIC_AUTH_SIGN_IN_ERRORS.REFRESH_TOKEN_REUSED.messageKey,
        message: 'AUTH.REFRESH_TOKEN_REUSED',
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when the user's password has expired per security policy and must be reset before sign-in. */
export class PublicAuthSignInPasswordExpiredException extends HttpException {
  readonly errorCode = 'AUTH.PASSWORD.EXPIRED';
  readonly messageKey = 'AUTH.PASSWORD.EXPIRED';

  constructor() {
    super(
      {
        success: false,
        message: 'Your password has expired by security policy. Please reset your password to sign in.',
        data: null,
        error: 'FORBIDDEN',
        errorCode: 'AUTH.PASSWORD.EXPIRED',
        statusCode: HttpStatus.FORBIDDEN,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}

/** Thrown when security policy mandates MFA and the user has not completed MFA enrollment. */
export class PublicAuthSignInMfaEnrollmentRequiredException extends HttpException {
  readonly errorCode = 'AUTH.MFA.ENROLLMENT_REQUIRED';
  readonly messageKey = 'AUTH.MFA.ENROLLMENT_REQUIRED';

  constructor() {
    super(
      {
        success: false,
        message: 'Multi-factor authentication (MFA) enrollment is required by security policy before signing in.',
        data: null,
        error: 'FORBIDDEN',
        errorCode: 'AUTH.MFA.ENROLLMENT_REQUIRED',
        statusCode: HttpStatus.FORBIDDEN,
      },
      HttpStatus.FORBIDDEN,
    );
  }
}
