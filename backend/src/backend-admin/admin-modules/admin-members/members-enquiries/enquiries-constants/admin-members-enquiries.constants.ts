// RESPONSIBILITY: Constants, allowlists, events, messages, and error codes for member enquiries (CRM).
// FLOW: controllers | services | exceptions | dto | mappers -> admin-members-enquiries.constants.ts

export const ADMIN_MEMBERS_ENQUIRIES_RATE_TIER = 'ADMIN_STANDARD' as const;
export const ADMIN_MEMBERS_ENQUIRIES_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;
export const ADMIN_MEMBERS_ENQUIRIES_EVENT_SCHEMA_VERSION = 1 as const;

export const ENQUIRY_STATUSES = ['NEW', 'FOLLOW_UP', 'VISITED', 'CONVERTED', 'LOST'] as const;
export const ENQUIRY_FORMATS = ['json', 'rag'] as const;

export const ENQUIRY_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ENQUIRY_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const ENQUIRY_PHONE_RE = /^[6-9]\d{9}$/;

export const ADMIN_MEMBERS_ENQUIRIES_EVENTS = {
  CREATED: 'MEMBER.ENQUIRY.CREATED',
  UPDATED: 'MEMBER.ENQUIRY.UPDATED',
  DELETED: 'MEMBER.ENQUIRY.DELETED',
  STATUS_UPDATED: 'MEMBER.ENQUIRY.STATUS_UPDATED',
  FOLLOW_UP_ADDED: 'MEMBER.ENQUIRY.FOLLOW_UP_ADDED',
} as const;

export const ADMIN_MEMBERS_ENQUIRIES_MESSAGES = {
  LISTED: 'ADMIN.ENQUIRIES_LISTED',
  RETRIEVED: 'ADMIN.ENQUIRY_RETRIEVED',
  CREATED: 'ADMIN.ENQUIRY_CREATED',
  UPDATED: 'ADMIN.ENQUIRY_UPDATED',
  DELETED: 'ADMIN.ENQUIRY_DELETED',
  STATUS_UPDATED: 'ADMIN.ENQUIRY_STATUS_UPDATED',
  FOLLOW_UP_ADDED: 'ADMIN.ENQUIRY_FOLLOWUP_ADDED',
  STAFF_LISTED: 'ADMIN.ENQUIRY_STAFF_LISTED',
  SHIFTS_LISTED: 'ADMIN.ENQUIRY_SHIFTS_LISTED',
} as const;

export const ADMIN_MEMBERS_ENQUIRIES_ERRORS = {
  VALIDATION_FAILED: { error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', messageKey: 'errors.admin_members_enquiries.validationFailed' },
  UNAUTHORIZED: { error: 'UNAUTHORIZED', errorCode: 'ADMIN.MEMBERS_ENQUIRIES.UNAUTHORIZED', messageKey: 'errors.admin_members_enquiries.unauthorized' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN.MEMBERS_ENQUIRIES.NOT_FOUND', messageKey: 'errors.admin_members_enquiries.notFound' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN.MEMBERS_ENQUIRIES.CONFLICT', messageKey: 'errors.admin_members_enquiries.conflict' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN.MEMBERS_ENQUIRIES.DATABASE_UNAVAILABLE', messageKey: 'errors.admin_members_enquiries.databaseUnavailable' },
  TRANSACTION_FAILED: { error: 'INTERNAL_ERROR', errorCode: 'ADMIN.MEMBERS_ENQUIRIES.TRANSACTION_FAILED', messageKey: 'errors.admin_members_enquiries.transactionFailed' },
} as const;
