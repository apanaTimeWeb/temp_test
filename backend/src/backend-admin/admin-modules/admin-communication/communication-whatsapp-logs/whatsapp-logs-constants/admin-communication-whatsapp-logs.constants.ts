// RESPONSIBILITY: Constants, enums, Rule 50 events, messages, and error codes for WhatsApp logs.
// FLOW: controllers | dto | exceptions | repositories | services -> admin-communication-whatsapp-logs.constants.ts

export const ADMIN_WA_LOGS_RATE_TIER = 'ADMIN_COMM_STANDARD' as const;
export const ADMIN_WA_LOGS_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;
export const ADMIN_WA_LOGS_OUTBOX_SCHEMA_VERSION = 1 as const;
export const ADMIN_WA_LOGS_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const ADMIN_WA_LOGS_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_WA_DELIVERY_STATUS_VALUES = ['QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED'] as const;

export const ADMIN_WA_LOGS_EVENTS = {
  DISPATCHED: 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
  STATUS_UPDATED: 'COMMUNICATION.WHATSAPP_LOG.STATUS_UPDATED',
} as const;

export const ADMIN_WA_LOGS_MESSAGES = {
  LISTED: 'ADMIN.WA_LOGS.LISTED',
  CREATED: 'ADMIN.WA_LOGS.CREATED',
  UPDATED: 'ADMIN.WA_LOGS.UPDATED',
} as const;

export const ADMIN_WA_LOGS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'ADMIN_WA_LOGS_VALIDATION_FAILED',
    messageKey: 'ADMIN.WA_LOGS.VALIDATION_FAILED',
  },
  UNAUTHORIZED: {
    error: 'UNAUTHORIZED',
    errorCode: 'ADMIN_WA_LOGS_UNAUTHORIZED',
    messageKey: 'ADMIN.WA_LOGS.UNAUTHORIZED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN_WA_LOGS_NOT_FOUND',
    messageKey: 'ADMIN.WA_LOGS.NOT_FOUND',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ADMIN_WA_LOGS_CONFLICT',
    messageKey: 'ADMIN.WA_LOGS.CONFLICT',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN_WA_LOGS_DB_UNAVAILABLE',
    messageKey: 'ADMIN.WA_LOGS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ADMIN_WA_LOGS_TX_FAILED',
    messageKey: 'ADMIN.WA_LOGS.TRANSACTION_FAILED',
  },
} as const;
