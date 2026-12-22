// RESPONSIBILITY: Canonical Rule 50 3-segment domain event names for settings-branding.
// FLOW: helpers/manifest -> superadmin-settings-branding-events.constants.ts

export const SUPERADMIN_SETTINGS_BRANDING_EVENTS = {
  UPDATED: 'SETTINGS.BRANDING.UPDATED',
} as const;

export type SuperadminSettingsBrandingEventName =
  (typeof SUPERADMIN_SETTINGS_BRANDING_EVENTS)[keyof typeof SUPERADMIN_SETTINGS_BRANDING_EVENTS];

export const BRANDING_OPERATION_TO_EVENT: Record<string, SuperadminSettingsBrandingEventName> = {
  UPDATE: SUPERADMIN_SETTINGS_BRANDING_EVENTS.UPDATED,
  BRANDING_UPDATED: SUPERADMIN_SETTINGS_BRANDING_EVENTS.UPDATED,
};
