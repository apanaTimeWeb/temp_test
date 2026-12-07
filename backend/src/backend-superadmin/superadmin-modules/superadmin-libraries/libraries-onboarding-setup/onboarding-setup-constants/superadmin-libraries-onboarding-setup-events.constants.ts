// RESPONSIBILITY: Local domain event names for libraries-onboarding-setup (Rule 50).
// FLOW: Onboarding services -> superadmin-libraries-onboarding-setup-events.constants.ts -> outbox metadata.

export const SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_EVENTS = Object.freeze({
  ONBOARDING_SAVED: 'LIBRARIES.ONBOARDING.SAVED',
  ONBOARDING_COMPLETED: 'LIBRARIES.ONBOARDING.COMPLETED',
  ONBOARDING_SKIPPED: 'LIBRARIES.ONBOARDING.SKIPPED',
} as const);
