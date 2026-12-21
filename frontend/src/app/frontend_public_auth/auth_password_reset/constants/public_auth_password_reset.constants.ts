/** Machine-readable error codes emitted by PublicAuthPasswordResetCommandController / filter. */
export const PUBLIC_AUTH_PASSWORD_RESET_ERROR_CODES = {
  OTP_INVALID_OR_EXPIRED: 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED',
  OTP_ATTEMPTS_EXCEEDED: 'AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED',
  IDEMPOTENCY_CONFLICT: 'AUTH.PASSWORD_RESET.IDEMPOTENCY_CONFLICT',
  DATABASE_UNAVAILABLE: 'AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE',
  RATE_LIMITED_FILTER: 'RATE_LIMIT.REQUEST.EXCEEDED',
  RATE_LIMITED_LEGACY: 'RATE_LIMIT.TOO_MANY_REQUESTS',
} as const;

/** Stable keys for the four fixed segments in the reset password-strength meter. */
export const PUBLIC_AUTH_PASSWORD_STRENGTH_SEGMENT_IDS = [
  'segment-one',
  'segment-two',
  'segment-three',
  'segment-four',
] as const;

/** Stable identities for the six OTP digit slots. */
export const PUBLIC_AUTH_OTP_SLOT_IDS = [
  'slot-1',
  'slot-2',
  'slot-3',
  'slot-4',
  'slot-5',
  'slot-6',
] as const;
