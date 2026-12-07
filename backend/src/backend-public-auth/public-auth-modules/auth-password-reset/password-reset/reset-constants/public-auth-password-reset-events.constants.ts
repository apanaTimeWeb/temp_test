// RESPONSIBILITY: Dedicated domain event constants for password reset (Rule 50, ISSUE-140).
// FLOW: PublicAuthPasswordResetService -> PUBLIC_AUTH_PASSWORD_RESET_EVENTS -> public.outbox_events
/** Domain events emitted by the password-reset sub-module (Rule 50). */
export const PUBLIC_AUTH_PASSWORD_RESET_EVENTS = {
  COMPLETED: 'AUTH.PASSWORD_RESET.COMPLETED',
  SESSIONS_REVOKED: 'AUTH.PASSWORD_RESET.SESSIONS_REVOKED',
} as const;
