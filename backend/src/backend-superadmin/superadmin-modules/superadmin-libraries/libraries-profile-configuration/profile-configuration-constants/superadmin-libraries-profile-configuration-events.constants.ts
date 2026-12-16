// RESPONSIBILITY: Local domain event names for libraries-profile-configuration (Rule 50).
// FLOW: controllers/services -> superadmin-libraries-profile-configuration-events.constants.ts

export const SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS = Object.freeze({
  PROFILE_UPDATED: 'LIBRARIES.PROFILE.UPDATED',
  PASSWORD_CHANGED: 'LIBRARIES.PROFILE.PASSWORD_CHANGED',
} as const);
