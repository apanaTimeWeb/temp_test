// RESPONSIBILITY: Defines OTP TTL, max attempts, timeout, rate tier, and error constants for password recovery (Rule 5, Rule 44, Rule 97).
// FLOW: PublicAuthPasswordRecoveryConstants -> Exceptions / Service / Repository

/** OTP validity lifetime in minutes. */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES = 15;
/** Maximum verification attempts allowed per issued OTP. */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_MAX_ATTEMPTS = 5;
/** Centralized public-auth rate-limit tier identifier (Rule 44). */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_RATE_TIER = 'PUBLIC_AUTH_STRICT' as const;
/** Explicit PostgreSQL transaction statement timeout in milliseconds (Rule 97). */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_TX_TIMEOUT_MS = 10_000 as const;

/** Machine-readable error codes and i18n keys for password recovery (Rule 64, Rule 107). */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.auth_password_recovery.validationFailed',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE',
    messageKey: 'errors.auth_password_recovery.databaseUnavailable',
  },
  IDEMPOTENCY_CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'AUTH.PASSWORD_RECOVERY.IDEMPOTENCY_CONFLICT',
    messageKey: 'errors.auth_password_recovery.idempotencyConflict',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'AUTH.PASSWORD_RECOVERY.TRANSACTION_FAILED',
    messageKey: 'errors.auth_password_recovery.transactionFailed',
  },
} as const;

export const PUBLIC_AUTH_PASSWORD_RECOVERY_AUDIT_ACTION = 'AUTH.PASSWORD_RECOVERY.OTP_ISSUED' as const;
export const PUBLIC_AUTH_PASSWORD_RECOVERY_DEFAULT_ACTOR_ROLE = 'PUBLIC_USER' as const;
