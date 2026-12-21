// RESPONSIBILITY: Defines timeout, rate tier, audit, and error constants for password reset (Rule 5, Rule 44, Rule 97).
// FLOW: PublicAuthPasswordResetConstants -> Exceptions / Service / Repository

/** Centralized public-auth rate-limit tier identifier (Rule 44). */
export const PUBLIC_AUTH_PASSWORD_RESET_RATE_TIER = 'PUBLIC_AUTH_STRICT' as const;
/** Explicit PostgreSQL transaction statement timeout in milliseconds (Rule 97). */
export const PUBLIC_AUTH_PASSWORD_RESET_TX_TIMEOUT_MS = 10_000 as const;

/** Machine-readable error codes and i18n keys for password reset (Rule 64, Rule 107). */
export const PUBLIC_AUTH_PASSWORD_RESET_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.auth_password_reset.validationFailed',
  },
  OTP_INVALID_OR_EXPIRED: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED',
    messageKey: 'errors.auth_password_reset.otpInvalidOrExpired',
  },
  OTP_ATTEMPTS_EXCEEDED: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED',
    messageKey: 'errors.auth_password_reset.otpAttemptsExceeded',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE',
    messageKey: 'errors.auth_password_reset.databaseUnavailable',
  },
  IDEMPOTENCY_CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'AUTH.PASSWORD_RESET.IDEMPOTENCY_CONFLICT',
    messageKey: 'errors.auth_password_reset.idempotencyConflict',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'AUTH.PASSWORD_RESET.TRANSACTION_FAILED',
    messageKey: 'errors.auth_password_reset.transactionFailed',
  },
} as const;

export const PUBLIC_AUTH_PASSWORD_RESET_AUDIT_ACTION = 'AUTH.PASSWORD_RESET.COMPLETED' as const;
export const PUBLIC_AUTH_PASSWORD_RESET_DEFAULT_ACTOR_ROLE = 'PUBLIC_USER' as const;
