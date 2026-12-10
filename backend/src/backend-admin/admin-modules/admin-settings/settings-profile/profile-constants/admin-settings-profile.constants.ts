// RESPONSIBILITY: Constants, rate-tier, and error codes for admin settings profile.
// FLOW: AdminSettingsProfileCommandController | AdminSettingsProfileQueryController | AdminSettingsProfileValidationException -> admin-settings-profile.constants.ts

export const ADMIN_SETTINGS_PROFILE_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_SETTINGS_PROFILE_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_settings_profile.validationFailed',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.SETTINGS_PROFILE.NOT_FOUND',
    messageKey: 'errors.admin_settings_profile.notFound',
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
