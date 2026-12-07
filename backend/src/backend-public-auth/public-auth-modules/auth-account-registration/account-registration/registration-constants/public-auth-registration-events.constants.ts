// RESPONSIBILITY: Dedicated domain event constants for account registration (Rule 50, ISSUE-140).
// FLOW: PublicAuthAccountRegistrationService -> PUBLIC_AUTH_REGISTRATION_EVENTS -> public.outbox_events
/** Domain events emitted by the account-registration sub-module (Rule 50). */
export const PUBLIC_AUTH_REGISTRATION_EVENTS = {
  CREATED: 'AUTH.REGISTRATION.CREATED',
} as const;
