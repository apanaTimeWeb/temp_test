// RESPONSIBILITY: Constants and error codes for manager security settings.
// FLOW: ManagerSettingsSecurityCommandController | ManagerSettingsSecurityQueryController | ManagerSettingsSecurityValidationException -> manager-settings-security.constants.ts

export const MANAGER_SECURITY_RATE_TIERS = {
  READ: 'MANAGER_SETTINGS_READ',
  WRITE: 'MANAGER_SETTINGS_WRITE',
} as const;

export const MANAGER_SECURITY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_SECURITY_VALIDATION_FAILED',
    messageKey: 'MANAGER.SECURITY.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_SECURITY_NOT_FOUND',
    messageKey: 'MANAGER.SECURITY.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_SECURITY_DB_UNAVAILABLE',
    messageKey: 'MANAGER.SECURITY.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_SECURITY_TX_FAILED',
    messageKey: 'MANAGER.SECURITY.TRANSACTION_FAILED',
  },
} as const;
