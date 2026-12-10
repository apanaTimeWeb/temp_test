// RESPONSIBILITY: Constants and error codes for manager help and support.
// FLOW: ManagerSettingsHelpSupportCommandController | ManagerSettingsHelpSupportQueryController | ManagerSettingsHelpSupportValidationException -> manager-settings-help-support.constants.ts

export const MANAGER_HELP_SUPPORT_RATE_TIERS = {
  READ: 'MANAGER_SETTINGS_READ',
  WRITE: 'MANAGER_SETTINGS_WRITE',
} as const;

export const MANAGER_HELP_SUPPORT_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_SUPPORT_VALIDATION_FAILED',
    messageKey: 'MANAGER.SUPPORT.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_SUPPORT_NOT_FOUND',
    messageKey: 'MANAGER.SUPPORT.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_SUPPORT_DB_UNAVAILABLE',
    messageKey: 'MANAGER.SUPPORT.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_SUPPORT_TX_FAILED',
    messageKey: 'MANAGER.SUPPORT.TRANSACTION_FAILED',
  },
} as const;
