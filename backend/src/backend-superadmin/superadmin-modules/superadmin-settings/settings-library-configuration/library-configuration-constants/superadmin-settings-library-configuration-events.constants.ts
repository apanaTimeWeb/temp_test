// RESPONSIBILITY: Canonical Rule 50 3-segment domain event names for settings-library-configuration.
// FLOW: helpers/manifest -> superadmin-settings-library-configuration-events.constants.ts

export const SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_EVENTS = {
  UPDATED: 'SETTINGS.LIBRARY_CONFIG.UPDATED',
} as const;

export type SuperadminSettingsLibraryConfigurationEventName =
  (typeof SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_EVENTS)[keyof typeof SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_EVENTS];

export const LIBRARY_CONFIG_OPERATION_TO_EVENT: Record<
  string,
  SuperadminSettingsLibraryConfigurationEventName
> = {
  UPDATE: SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_EVENTS.UPDATED,
  LIBRARY_CONFIG_UPDATED: SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_EVENTS.UPDATED,
};
