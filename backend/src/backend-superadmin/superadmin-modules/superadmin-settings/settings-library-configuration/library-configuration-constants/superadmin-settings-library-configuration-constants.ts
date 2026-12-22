// RESPONSIBILITY: Module constants for settings-library-configuration (keys, permissions, bounds, allowed formats).
// FLOW: service/repository/controllers/dto -> superadmin-settings-library-configuration-constants.ts

export const SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_CONSTANTS = {
  MODULE_KEY: 'settings-library-configuration',
  DEFAULT_CONFIG_KEY: 'default',
  BASE_PATHS: [
    'superadmin/settings/library-configuration',
    'api/v1/superadmin/settings/library-configuration',
  ] as const,
  PERMISSIONS: {
    VIEW: 'superadmin.settings.library_config.view',
    UPDATE: 'superadmin.settings.library_config.update',
  },
  VALIDATION: {
    MIN_NAME: 2,
    MAX_APP_NAME: 80,
    MAX_LIBRARY_NAME: 120,
    MAX_FILE_NAME: 160,
    MAX_UPI_ID: 128,
    MAX_SENDER_ID: 120,
    MAX_IMAGE_DATA_URL_LENGTH: 400_000,
    MAX_DAYS: 365,
    MAX_PENALTY: 1_000_000,
  },
  ALLOWED_FORMATS: ['json', 'rag'] as const,
  ALLOWED_CHANNELS: ['EMAIL', 'SMS', 'WHATSAPP'] as const,
  DATA_IMAGE_REGEX: /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i,
  UUID_REGEX: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;
