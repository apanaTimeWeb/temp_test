// RESPONSIBILITY: Defines error codes and domain events for password reset.
// FLOW: PublicAuthPasswordResetConstants -> Exceptions / Service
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
} as const;

export const PUBLIC_AUTH_PASSWORD_RESET_EVENTS = {
  COMPLETED: 'AUTH.PASSWORD_RESET.COMPLETED',
  SESSIONS_REVOKED: 'AUTH.PASSWORD_RESET.SESSIONS_REVOKED',
} as const;
