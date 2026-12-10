// RESPONSIBILITY: Constants, enums, events, and error codes for notification center.
// FLOW: AdminCommunicationNotificationCenterCommandController | AdminCommunicationNotificationCenterQueryController | AdminCommunicationNotificationCreateDto | AdminNotificationCenterValidationException -> admin-communication-notification-center.constants.ts

export const ADMIN_NOTIFICATION_CENTER_RATE_TIER = 'ADMIN_COMM_STANDARD' as const;

export const ADMIN_NOTIFICATION_PRIORITY_VALUES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

export const ADMIN_NOTIFICATION_CENTER_EVENTS = {
  CREATED: 'admin.communication.notification.created',
  READ: 'admin.communication.notification.read',
  ALL_READ: 'admin.communication.notification.all_read',
} as const;

export const ADMIN_NOTIFICATION_CENTER_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_NOTIF_VALIDATION_FAILED', messageKey: 'ADMIN.NOTIF.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_NOTIF_NOT_FOUND', messageKey: 'ADMIN.NOTIF.NOT_FOUND' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_NOTIF_DB_UNAVAILABLE', messageKey: 'ADMIN.NOTIF.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_NOTIF_TX_FAILED', messageKey: 'ADMIN.NOTIF.TRANSACTION_FAILED' },
} as const;
