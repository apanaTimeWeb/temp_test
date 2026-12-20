// RESPONSIBILITY: Constants, rate-tier, message keys, and error codes for admin security settings.
// FLOW: controllers | service | exceptions -> admin-settings-security.constants.ts

export const ADMIN_SETTINGS_SECURITY_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_SETTINGS_SECURITY_EVENT_SCHEMA_VERSION = 1 as const;
export const ADMIN_SETTINGS_SECURITY_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ADMIN_SETTINGS_SECURITY_IP_OR_CIDR_RE = /^([0-9a-fA-F:.]+)(\/\d{1,3})?$/;

export const ADMIN_SETTINGS_SECURITY_MESSAGES = {
  POLICY_RETRIEVED: 'ADMIN.SETTINGS_SECURITY_POLICY_RETRIEVED',
  POLICY_UPDATED: 'ADMIN.SETTINGS_SECURITY_POLICY_UPDATED',
  FRAUD_ALERTS_LISTED: 'ADMIN.SETTINGS_SECURITY_FRAUD_ALERTS_LISTED',
  SESSIONS_LISTED: 'ADMIN.SETTINGS_SECURITY_SESSIONS_LISTED',
  SESSION_REVOKED: 'ADMIN.SETTINGS_SECURITY_SESSION_REVOKED',
  SESSIONS_REVOKED: 'ADMIN.SETTINGS_SECURITY_SESSIONS_REVOKED',
  FAILED_LOGINS_LISTED: 'ADMIN.SETTINGS_SECURITY_FAILED_LOGINS_LISTED',
  USERS_LISTED: 'ADMIN.SETTINGS_SECURITY_USERS_LISTED',
  USER_STATUS_UPDATED: 'ADMIN.SETTINGS_SECURITY_USER_STATUS_UPDATED',
  EVENTS_LISTED: 'ADMIN.SETTINGS_SECURITY_EVENTS_LISTED',
} as const;

export const ADMIN_SETTINGS_SECURITY_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    messageKey: 'errors.admin_settings_security.validationFailed',
  },
  UNAUTHORIZED: {
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.ACTOR.MISSING',
    messageKey: 'errors.admin_settings_security.unauthorized',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN.SETTINGS_SECURITY.NOT_FOUND',
    messageKey: 'errors.admin_settings_security.notFound',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ADMIN.SETTINGS_SECURITY.CONFLICT',
    messageKey: 'errors.admin_settings_security.conflict',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN.SETTINGS_SECURITY.DATABASE_UNAVAILABLE',
    messageKey: 'errors.admin_settings_security.databaseUnavailable',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_ERROR',
    errorCode: 'ADMIN.SETTINGS_SECURITY.TRANSACTION_FAILED',
    messageKey: 'errors.admin_settings_security.transactionFailed',
  },
} as const;
