// RESPONSIBILITY: Constants and error codes for admin support tickets.
// FLOW: AdminSettingsSupportCommandController | AdminSettingsSupportQueryController | AdminSettingsSupportValidationException -> admin-settings-support.constants.ts

export const ADMIN_SETTINGS_SUPPORT_RATE_TIER = 'ADMIN_STANDARD' as const;

export const ADMIN_SETTINGS_SUPPORT_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_settings_support.validationFailed' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SETTINGS_SUPPORT.NOT_FOUND', messageKey: 'errors.admin_settings_support.notFound' },
  IDEMPOTENCY_CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SETTINGS_SUPPORT.IDEMPOTENCY_CONFLICT', messageKey: 'errors.admin_settings_support.idempotencyConflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SETTINGS_SUPPORT.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_settings_support.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SETTINGS_SUPPORT.TRANSACTION_FAILED', messageKey: 'errors.admin_settings_support.transactionFailed' },
} as const;
