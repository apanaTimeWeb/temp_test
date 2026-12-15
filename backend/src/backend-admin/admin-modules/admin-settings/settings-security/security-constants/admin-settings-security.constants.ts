// RESPONSIBILITY: Constants and error codes for admin security settings.
// FLOW: AdminSettingsSecurityCommandController | AdminSettingsSecurityQueryController | AdminSettingsSecurityValidationException -> admin-settings-security.constants.ts

export const ADMIN_SETTINGS_SECURITY_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_SETTINGS_SECURITY_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_settings_security.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SETTINGS_SECURITY.NOT_FOUND', messageKey: 'errors.admin_settings_security.notFound' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SETTINGS_SECURITY.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_settings_security.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SETTINGS_SECURITY.TRANSACTION_FAILED', messageKey: 'errors.admin_settings_security.transactionFailed' },
} as const;
