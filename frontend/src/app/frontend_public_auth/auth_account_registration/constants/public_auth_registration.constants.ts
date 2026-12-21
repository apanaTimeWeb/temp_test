/** Stable identities for the four fixed positions in the registration password-strength meter. */
export const PUBLIC_AUTH_REGISTRATION_PASSWORD_STRENGTH_SEGMENT_IDS = [
  'segment-one',
  'segment-two',
  'segment-three',
  'segment-four',
] as const;

/** Registration lifecycle status enum mirrored from backend PublicAuthRegistrationStatus. */
export const PUBLIC_AUTH_REGISTRATION_STATUS_IDS = [
  'PENDING_WIZARD',
  'COMPLETED',
  'CANCELLED',
] as const;

/** Machine-readable error codes emitted by PublicAuthAccountRegistrationCommandController / filter. */
export const PUBLIC_AUTH_REGISTRATION_ERROR_CODES = {
  EMAIL_ALREADY_REGISTERED: 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED',
  PHONE_ALREADY_REGISTERED: 'AUTH.REGISTRATION.PHONE_ALREADY_REGISTERED',
  IDEMPOTENCY_CONFLICT: 'AUTH.REGISTRATION.IDEMPOTENCY_CONFLICT',
  DATABASE_UNAVAILABLE: 'AUTH.REGISTRATION.DATABASE_UNAVAILABLE',
  RATE_LIMITED_FILTER: 'RATE_LIMIT.REQUEST.EXCEEDED',
  RATE_LIMITED_LEGACY: 'RATE_LIMIT.TOO_MANY_REQUESTS',
} as const;
