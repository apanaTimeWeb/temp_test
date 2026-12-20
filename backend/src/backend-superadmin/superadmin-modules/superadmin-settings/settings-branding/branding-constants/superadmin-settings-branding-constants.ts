// RESPONSIBILITY: Module constants for settings-branding (keys, permissions, validation bounds, allowed formats).
// FLOW: service/repository/controllers/dto -> superadmin-settings-branding-constants.ts

export const SUPERADMIN_SETTINGS_BRANDING_CONSTANTS = {
  MODULE_KEY: 'settings-branding',
  DEFAULT_BRANDING_KEY: 'default',
  BASE_PATHS: ['superadmin/settings/branding', 'api/v1/superadmin/settings/branding'] as const,
  PERMISSIONS: {
    VIEW: 'superadmin.settings.branding.view',
    UPDATE: 'superadmin.settings.branding.update',
  },
  VALIDATION: {
    MIN_LIBRARY_NAME: 2,
    MAX_LIBRARY_NAME: 80,
    MAX_TAGLINE: 120,
    MAX_LOGO_FILE_NAME: 160,
    MAX_LOGO_DATA_URL_LENGTH: 400_000,
  },
  ALLOWED_FORMATS: ['json', 'rag'] as const,
  HEX_COLOR_REGEX: /^#[0-9a-fA-F]{6}$/,
  DATA_IMAGE_REGEX: /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i,
  UUID_REGEX: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;
