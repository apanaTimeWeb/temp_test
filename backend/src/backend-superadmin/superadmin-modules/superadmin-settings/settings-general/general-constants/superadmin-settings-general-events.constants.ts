// RESPONSIBILITY: Canonical Rule 50 3-segment domain event names for settings-general.
// FLOW: helpers/manifest -> superadmin-settings-general-events.constants.ts

export const SUPERADMIN_SETTINGS_GENERAL_EVENTS = {
  UPDATED: 'SETTINGS.GENERAL.UPDATED',
  RESET: 'SETTINGS.GENERAL.RESET',
} as const;

export type SuperadminSettingsGeneralEventName =
  (typeof SUPERADMIN_SETTINGS_GENERAL_EVENTS)[keyof typeof SUPERADMIN_SETTINGS_GENERAL_EVENTS];

export const GENERAL_OPERATION_TO_EVENT: Record<string, SuperadminSettingsGeneralEventName> = {
  UPDATE: SUPERADMIN_SETTINGS_GENERAL_EVENTS.UPDATED,
  INIT: SUPERADMIN_SETTINGS_GENERAL_EVENTS.UPDATED,
  RESET: SUPERADMIN_SETTINGS_GENERAL_EVENTS.RESET,
};
