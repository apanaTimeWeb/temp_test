// RESPONSIBILITY: Constants, enums, events, and error codes for communication notices.
// FLOW: AdminCommunicationNoticeCreateDto | AdminCommunicationNoticesCommandController | AdminCommunicationNoticesQueryController | AdminCommunicationNoticesValidationException -> admin-communication-notices.constants.ts

export const ADMIN_COMMUNICATION_NOTICES_RATE_TIER = 'ADMIN_COMM_STANDARD' as const;

export const ADMIN_NOTICE_PRIORITY_VALUES = ['STANDARD', 'URGENT', 'EMERGENCY'] as const;

export const ADMIN_COMMUNICATION_NOTICES_EVENTS = {
  CREATED: 'admin.communication.notice.created',
  DELETED: 'admin.communication.notice.deleted',
} as const;

export const ADMIN_COMMUNICATION_NOTICES_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_NOTICES_VALIDATION_FAILED', messageKey: 'ADMIN.NOTICES.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_NOTICES_NOT_FOUND', messageKey: 'ADMIN.NOTICES.NOT_FOUND' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_NOTICES_DB_UNAVAILABLE', messageKey: 'ADMIN.NOTICES.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_NOTICES_TX_FAILED', messageKey: 'ADMIN.NOTICES.TRANSACTION_FAILED' },
} as const;
