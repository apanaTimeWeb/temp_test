// RESPONSIBILITY: Constants, rate-tier, message keys, and error codes for admin support tickets.
// FLOW: controllers | service | exceptions -> admin-settings-support.constants.ts

export const ADMIN_SETTINGS_SUPPORT_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_SETTINGS_SUPPORT_EVENT_SCHEMA_VERSION = 1 as const;
export const ADMIN_SETTINGS_SUPPORT_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_SETTINGS_SUPPORT_MESSAGES = {
  LISTED: 'ADMIN.SETTINGS_SUPPORT_LISTED',
  RETRIEVED: 'ADMIN.SETTINGS_SUPPORT_RETRIEVED',
  CREATED: 'ADMIN.SETTINGS_SUPPORT_CREATED',
  REPLIED: 'ADMIN.SETTINGS_SUPPORT_REPLIED',
  STATUS_UPDATED: 'ADMIN.SETTINGS_SUPPORT_STATUS_UPDATED',
  ATTACHMENT_UPLOADED: 'ADMIN.SETTINGS_SUPPORT_ATTACHMENT_UPLOADED',
  ANNOUNCEMENTS_LISTED: 'ADMIN.SETTINGS_SUPPORT_ANNOUNCEMENTS_LISTED',
} as const;

export const ADMIN_SETTINGS_SUPPORT_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_settings_support.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'AUTH.ACTOR.MISSING', messageKey: 'errors.admin_settings_support.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SETTINGS_SUPPORT.NOT_FOUND', messageKey: 'errors.admin_settings_support.notFound' },
  IDEMPOTENCY_CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SETTINGS_SUPPORT.IDEMPOTENCY_CONFLICT', messageKey: 'errors.admin_settings_support.idempotencyConflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SETTINGS_SUPPORT.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_settings_support.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SETTINGS_SUPPORT.TRANSACTION_FAILED', messageKey: 'errors.admin_settings_support.transactionFailed' },
} as const;
