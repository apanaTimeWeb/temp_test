// RESPONSIBILITY: Defines OTP TTL, max attempts, and error constants for password recovery.
// FLOW: PublicAuthPasswordRecoveryConstants -> Exceptions / Service / Repository
export const PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_TTL_MINUTES = 15;
export const PUBLIC_AUTH_PASSWORD_RECOVERY_OTP_MAX_ATTEMPTS = 5;
export const PUBLIC_AUTH_PASSWORD_RECOVERY_RATE_TIER = 'PUBLIC_AUTH_STRICT' as const;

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
    error: 'INTERNAL_ERROR',
    errorCode: 'AUTH.PASSWORD_RECOVERY.TRANSACTION_FAILED',
    messageKey: 'errors.auth_password_recovery.transactionFailed',
  },
} as const;

export const PUBLIC_AUTH_PASSWORD_RECOVERY_EVENTS = {
  OTP_ISSUED: 'AUTH.PASSWORD_RECOVERY.OTP_ISSUED',
} as const;

export const PUBLIC_AUTH_PASSWORD_RECOVERY_AUDIT_ACTION = 'AUTH.PASSWORD_RECOVERY.OTP_ISSUED';
export const PUBLIC_AUTH_PASSWORD_RECOVERY_DEFAULT_ACTOR_ROLE = 'PUBLIC_USER';
