// RESPONSIBILITY: Dedicated domain events constants for public auth sign-in (Rule 50, ISSUE-140).
// FLOW: PublicAuthSignInService -> PUBLIC_AUTH_SIGN_IN_EVENTS -> public.outbox_events
/** Domain events emitted by the sign-in sub-module (Rule 50). */
export const PUBLIC_AUTH_SIGN_IN_EVENTS = {
  SESSION_CREATED: 'AUTH.SIGN_IN.SESSION_CREATED',
  SESSION_REFRESHED: 'AUTH.SIGN_IN.SESSION_REFRESHED',
  SESSION_REVOKED: 'AUTH.SIGN_IN.SESSION_REVOKED',
  LOGIN_FAILED: 'AUTH.SIGN_IN.LOGIN_FAILED',
} as const;
