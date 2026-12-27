// RESPONSIBILITY: Constants, rate-tier, message keys, and error codes for admin settings profile.
// FLOW: AdminSettingsProfileCommandController | AdminSettingsProfileQueryController | AdminSettingsProfileService | AdminSettingsProfileExceptions -> admin-settings-profile.constants.ts

export const ADMIN_SETTINGS_PROFILE_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_SETTINGS_PROFILE_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;
export const ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_SETTINGS_PROFILE_EVENT_SCHEMA_VERSION = 1 as const;
export const ADMIN_SETTINGS_PROFILE_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ADMIN_SETTINGS_PROFILE_LOGO_URL_RE = /^($|https?:\/\/\S+|\/\S+)$/i;
export const ADMIN_SETTINGS_PROFILE_MAX_SESSIONS = 25;
export const ADMIN_SETTINGS_PROFILE_MAX_HISTORY = 50;

export const ADMIN_SETTINGS_PROFILE_MESSAGES = {
  RETRIEVED: 'ADMIN.SETTINGS_PROFILE_RETRIEVED',
  UPDATED: 'ADMIN.SETTINGS_PROFILE_UPDATED',
  ACCOUNT_UPDATED: 'ADMIN.SETTINGS_PROFILE_ACCOUNT_UPDATED',
  PASSWORD_UPDATED: 'ADMIN.PASSWORD_UPDATED',
  SESSIONS_LISTED: 'ADMIN.PROFILE_SESSIONS_LISTED',
  SESSION_REVOKED: 'ADMIN.PROFILE_SESSION_REVOKED',
  HISTORY_LISTED: 'ADMIN.PROFILE_HISTORY_LISTED',
  SUBSCRIPTION_RETRIEVED: 'ADMIN.PROFILE_SUBSCRIPTION_RETRIEVED',
} as const;

export const ADMIN_SETTINGS_PROFILE_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_settings_profile.validationFailed',
  },
  UNAUTHORIZED: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.ACTOR.MISSING',
    messageKey: 'errors.admin_settings_profile.unauthorized',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.SETTINGS_PROFILE.NOT_FOUND',
    messageKey: 'errors.admin_settings_profile.notFound',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ADMIN.SETTINGS_PROFILE.CONFLICT',
    messageKey: 'errors.admin_settings_profile.conflict',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN.SETTINGS_PROFILE.DATABASE_UNAVAILABLE',
    messageKey: 'errors.admin_settings_profile.databaseUnavailable',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'ADMIN.SETTINGS_PROFILE.TRANSACTION_FAILED',
    messageKey: 'errors.admin_settings_profile.transactionFailed',
  },
} as const;
