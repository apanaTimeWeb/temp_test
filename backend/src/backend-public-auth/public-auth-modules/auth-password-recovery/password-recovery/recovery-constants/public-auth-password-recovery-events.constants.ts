// RESPONSIBILITY: Dedicated domain event constants for password recovery (Rule 50, ISSUE-140).
// FLOW: PublicAuthPasswordRecoveryService -> PUBLIC_AUTH_PASSWORD_RECOVERY_EVENTS -> public.outbox_events
/** Domain events emitted by the password-recovery sub-module (Rule 50). */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_EVENTS = {
  OTP_ISSUED: 'AUTH.PASSWORD_RECOVERY.OTP_ISSUED',
} as const;
