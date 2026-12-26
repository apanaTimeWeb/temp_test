// RESPONSIBILITY: Constants, enum allowlists, events, messages, and error codes for member blacklist.
// FLOW: controllers | services | exceptions | dto | mappers -> admin-members-blacklist.constants.ts

export const ADMIN_MEMBERS_BLACKLIST_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_MEMBERS_BLACKLIST_EVENT_SCHEMA_VERSION = 1 as const;

export const BLACKLIST_CATEGORIES_DB = [
  'THEFT_STOLEN_PROPERTY',
  'INDISCIPLINE_MISCONDUCT',
  'PHYSICAL_ALTERCATION',
  'PROPERTY_VANDALISM',
  'UNAUTHORIZED_OCCUPANCY',
  'FEE_DEFAULT_FRAUD',
  'OTHER',
] as const;

export const BLACKLIST_CATEGORIES_DTO = [...BLACKLIST_CATEGORIES_DB, 'DISCIPLINE'] as const;

export const BLACKLIST_BAN_SCOPES = ['NETWORK_WIDE', 'BRANCH_SPECIFIC'] as const;

export const BLACKLIST_BAN_DURATIONS_DB = [
  'PERMANENT',
  'TEMPORARY_30_DAYS',
  'TEMPORARY_90_DAYS',
  'TEMPORARY_180_DAYS',
  'TEMPORARY_1_YEAR',
] as const;

export const BLACKLIST_BAN_DURATIONS_DTO = [...BLACKLIST_BAN_DURATIONS_DB, 'TEMPORARY'] as const;

export const BLACKLIST_STATUSES = ['BLACKLISTED', 'REVOKED', 'EXPIRED'] as const;
export const BLACKLIST_FORMATS = ['json', 'rag'] as const;

export const BLACKLIST_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const BLACKLIST_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ADMIN_MEMBERS_BLACKLIST_EVENTS = {
  CREATED: 'ADMIN.MEMBERS_BLACKLIST.BLACKLISTED',
  REVOKED: 'ADMIN.MEMBERS_BLACKLIST.REVOKED',
} as const;

export const ADMIN_MEMBERS_BLACKLIST_MESSAGES = {
  LISTED: 'Blacklist records loaded successfully.',
  CREATED: 'Member added to blacklist successfully.',
  REVOKED: 'Blacklist ban revoked successfully.',
} as const;

export const ADMIN_MEMBERS_BLACKLIST_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_blacklist.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.MEMBERS_BLACKLIST.UNAUTHORIZED', messageKey: 'errors.admin_members_blacklist.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_BLACKLIST.NOT_FOUND', messageKey: 'errors.admin_members_blacklist.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.MEMBERS_BLACKLIST.CONFLICT', messageKey: 'errors.admin_members_blacklist.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_BLACKLIST.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_blacklist.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_BLACKLIST.TRANSACTION_FAILED', messageKey: 'errors.admin_members_blacklist.transactionFailed' },
} as const;
