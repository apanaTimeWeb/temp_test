// RESPONSIBILITY: Dedicated domain event constants for admin settings security (Rule 50).
// FLOW: AdminSettingsSecurityService | AdminSettingsSecurityWriteRepository -> admin-settings-security-events.constants.ts

export const ADMIN_SETTINGS_SECURITY_EVENTS = {
  POLICY_UPDATED: 'ADMIN.SETTINGS_SECURITY.POLICY_UPDATED',
  SESSION_REVOKED: 'ADMIN.SETTINGS_SECURITY.SESSION_REVOKED',
  OTHER_SESSIONS_REVOKED: 'ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED',
  USER_STATUS_UPDATED: 'ADMIN.SETTINGS_SECURITY.USER_STATUS_UPDATED',
} as const;
