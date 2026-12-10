// RESPONSIBILITY: Dedicated domain events for admin security settings (Rule 50).
// FLOW: controllers/services -> admin-settings-security-events.constants.ts

export const ADMIN_SETTINGS_SECURITY_EVENTS = {
  POLICY_UPDATED: 'ADMIN.SETTINGS_SECURITY.POLICY_UPDATED',
} as const;
