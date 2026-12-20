// RESPONSIBILITY: Constants, allowlists, events, messages, and error codes for member directory.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-members-directory.constants.ts

export const ADMIN_MEMBERS_DIRECTORY_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_MEMBERS_DIRECTORY_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_MEMBERS_DIRECTORY_EVENT_SCHEMA_VERSION = 1 as const;

export const MEMBER_STATUSES = ['ACTIVE', 'EXPIRED', 'SUSPENDED', 'BLOCKED', 'PENDING'] as const;
export const MEMBER_FEE_STATUSES = ['PAID', 'DUE'] as const;
export const MEMBER_WAIVER_CATEGORIES = ['EWS_ASSISTANCE', 'MERIT_SCHOLARSHIP', 'LATE_FEE_WAIVER', 'SPECIAL_ADMIN_DISCRETION'] as const;
export const MEMBER_FORMATS = ['json', 'rag'] as const;

export const MEMBER_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MEMBER_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_MEMBERS_DIRECTORY_EVENTS = {
  CREATED: 'ADMIN.MEMBERS_DIRECTORY.CREATED',
  UPDATED: 'ADMIN.MEMBERS_DIRECTORY.UPDATED',
  WAIVER_GRANTED: 'ADMIN.MEMBERS_DIRECTORY.WAIVER_GRANTED',
  DELETED: 'ADMIN.MEMBERS_DIRECTORY.DELETED',
} as const;

export const ADMIN_MEMBERS_DIRECTORY_MESSAGES = {
  LISTED: 'ADMIN.MEMBERS_LISTED',
  RETRIEVED: 'ADMIN.MEMBER_RETRIEVED',
  LEDGER_RETRIEVED: 'ADMIN.MEMBER_LEDGER_RETRIEVED',
  CREATED: 'ADMIN.MEMBER_CREATED',
  UPDATED: 'ADMIN.MEMBER_UPDATED',
  DELETED: 'ADMIN.MEMBER_DELETED',
  WAIVER_GRANTED: 'ADMIN.MEMBER_WAIVER_GRANTED',
  OPTIONS_LISTED: 'ADMIN.MEMBER_OPTIONS_LISTED',
} as const;

export const ADMIN_MEMBERS_DIRECTORY_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_directory.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.MEMBERS_DIRECTORY.UNAUTHORIZED', messageKey: 'errors.admin_members_directory.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_DIRECTORY.NOT_FOUND', messageKey: 'errors.admin_members_directory.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.MEMBERS_DIRECTORY.CONFLICT', messageKey: 'errors.admin_members_directory.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_DIRECTORY.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_directory.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_DIRECTORY.TRANSACTION_FAILED', messageKey: 'errors.admin_members_directory.transactionFailed' },
} as const;
