// RESPONSIBILITY: Constants, enums, Rule 50 events, messages, and error codes for notification center.
// FLOW: controllers | dto | exceptions | repositories | services -> admin-communication-notification-center.constants.ts

export const ADMIN_NOTIFICATION_CENTER_RATE_TIER = 'ADMIN_COMM_STANDARD' as const;
export const ADMIN_NOTIFICATION_CENTER_OUTBOX_SCHEMA_VERSION = 1 as const;
export const ADMIN_NOTIFICATION_CENTER_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_NOTIFICATION_PRIORITY_VALUES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

export const ADMIN_NOTIFICATION_CENTER_EVENTS = {
  CREATED: 'COMMUNICATION.NOTIFICATION.CREATED',
  READ: 'COMMUNICATION.NOTIFICATION.READ',
  ALL_READ: 'COMMUNICATION.NOTIFICATION.ALL_READ',
  DISMISSED: 'COMMUNICATION.NOTIFICATION.DISMISSED',
} as const;

export const ADMIN_NOTIFICATION_CENTER_MESSAGES = {
  LISTED: 'ADMIN.NOTIF.LISTED',
  CREATED: 'ADMIN.NOTIF.CREATED',
  READ: 'ADMIN.NOTIF.MARKED_READ',
  ALL_READ: 'ADMIN.NOTIF.ALL_READ',
  DISMISSED: 'ADMIN.NOTIF.DISMISSED',
} as const;

export const ADMIN_NOTIFICATION_CENTER_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'ADMIN_NOTIF_VALIDATION_FAILED',
    messageKey: 'ADMIN.NOTIF.VALIDATION_FAILED',
  },
  UNAUTHORIZED: {
    error: 'UNAUTHORIZED',
    errorCode: 'ADMIN_NOTIF_UNAUTHORIZED',
    messageKey: 'ADMIN.NOTIF.UNAUTHORIZED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ADMIN_NOTIF_NOT_FOUND',
    messageKey: 'ADMIN.NOTIF.NOT_FOUND',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ADMIN_NOTIF_CONFLICT',
    messageKey: 'ADMIN.NOTIF.CONFLICT',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN_NOTIF_DB_UNAVAILABLE',
    messageKey: 'ADMIN.NOTIF.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ADMIN_NOTIF_TX_FAILED',
    messageKey: 'ADMIN.NOTIF.TRANSACTION_FAILED',
  },
} as const;
