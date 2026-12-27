// RESPONSIBILITY: Constants, allowlists, messages, and error codes for admin branch settings.
// FLOW: controllers | services | exceptions | dto -> admin-settings-branches.constants.ts

export const ADMIN_SETTINGS_BRANCHES_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_SETTINGS_BRANCHES_EVENT_SCHEMA_VERSION = 1 as const;

export const BRANCH_STATUS_VALUES = ['ACTIVE', 'INACTIVE'] as const;
export const BRANCH_FORMAT_VALUES = ['json', 'rag'] as const;
export const BRANCH_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const BRANCH_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const BRANCH_CODE_RE = /^[A-Z0-9][A-Z0-9_-]{1,29}$/;

export const ADMIN_SETTINGS_BRANCHES_MESSAGES = {
  LISTED: 'ADMIN.SETTINGS_BRANCHES_LISTED',
  CREATED: 'ADMIN.SETTINGS_BRANCHES_CREATED',
  UPDATED: 'ADMIN.SETTINGS_BRANCHES_UPDATED',
  QUOTA_LOADED: 'ADMIN.SETTINGS_BRANCHES_QUOTA_LOADED',
  MANAGER_OPTIONS_LOADED: 'ADMIN.SETTINGS_BRANCHES_MANAGER_OPTIONS_LOADED',
} as const;

export const ADMIN_SETTINGS_BRANCHES_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_settings_branches.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.SETTINGS_BRANCHES.UNAUTHORIZED', messageKey: 'errors.admin_settings_branches.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.SETTINGS_BRANCHES.NOT_FOUND', messageKey: 'errors.admin_settings_branches.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.SETTINGS_BRANCHES.CONFLICT', messageKey: 'errors.admin_settings_branches.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.SETTINGS_BRANCHES.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_settings_branches.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.SETTINGS_BRANCHES.TRANSACTION_FAILED', messageKey: 'errors.admin_settings_branches.transactionFailed' },
} as const;
