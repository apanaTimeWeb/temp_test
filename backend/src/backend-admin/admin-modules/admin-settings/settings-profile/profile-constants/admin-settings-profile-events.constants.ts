// RESPONSIBILITY: Dedicated domain events constants for admin settings profile (Rule 50).
// FLOW: controllers/services -> admin-settings-profile-events.constants.ts

export const ADMIN_SETTINGS_PROFILE_EVENTS = {
  UPDATED: 'ADMIN.SETTINGS_PROFILE.UPDATED',
  ACCOUNT_UPDATED: 'ADMIN.SETTINGS_PROFILE.ACCOUNT_UPDATED',
  PASSWORD_CHANGED: 'ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED',
  SESSION_REVOKED: 'ADMIN.SETTINGS_PROFILE.SESSION_REVOKED',
} as const;
