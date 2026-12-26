// RESPONSIBILITY: Constants, registered event names, error codes, and message keys for manager notification center.
// FLOW: controllers | services | repositories | exceptions -> manager-communication-notification-center.constants.ts

export const MANAGER_NOTIFICATION_CENTER_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_COMMUNICATION_READ',
  WRITE: 'MANAGER_COMMUNICATION_WRITE',
});

export const MANAGER_NOTIFICATION_CHANNELS = ['SMS', 'Email', 'WhatsApp'] as const;
export type ManagerNotificationChannel = (typeof MANAGER_NOTIFICATION_CHANNELS)[number];
export type ManagerNotificationDisplayChannel = ManagerNotificationChannel | 'In-App';

export const MANAGER_NOTIFICATION_TARGET_ROLES = ['STUDENT', 'MEMBER', 'STAFF', 'MANAGER', 'ADMIN'] as const;
export type ManagerNotificationTargetRole = (typeof MANAGER_NOTIFICATION_TARGET_ROLES)[number];

export const MANAGER_NOTIFICATION_STATUSES = ['Queued', 'Delivered', 'Failed', 'Not Configured'] as const;
export type ManagerNotificationDeliveryStatus = (typeof MANAGER_NOTIFICATION_STATUSES)[number];

export const MANAGER_NOTIFICATION_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type ManagerNotificationPriority = (typeof MANAGER_NOTIFICATION_PRIORITIES)[number];

export const MANAGER_NOTIFICATION_CENTER_LIMITS = Object.freeze({
  RECIPIENT_MAX: 160,
  TYPE_MAX: 64,
  MESSAGE_MAX: 2000,
  SEARCH_MAX: 100,
  LIST_LIMIT_MAX: 100,
  MEMBER_OPTIONS_DEFAULT: 50,
  MEMBER_OPTIONS_LIMIT: 100,
  QUICK_TEMPLATES_LIMIT: 20,
});

export const MANAGER_NOTIFICATION_CENTER_EVENTS = Object.freeze({
  CREATED: 'COMMUNICATION.NOTIFICATION.CREATED',
  READ: 'COMMUNICATION.NOTIFICATION.READ',
  UNREAD: 'COMMUNICATION.NOTIFICATION.UNREAD',
  ALL_READ: 'COMMUNICATION.NOTIFICATION.ALL_READ',
  DISMISSED: 'COMMUNICATION.NOTIFICATION.DISMISSED',
});

export const MANAGER_NOTIFICATION_CENTER_MESSAGES = Object.freeze({
  LISTED: 'MANAGER.NOTIF.LISTED',
  SENT: 'MANAGER.NOTIF.SENT',
  MARKED_READ: 'MANAGER.NOTIF.MARKED_READ',
  CLEARED: 'MANAGER.NOTIF.CLEARED',
  DISMISSED: 'MANAGER.NOTIF.DISMISSED',
  MEMBER_OPTIONS_LISTED: 'MANAGER.NOTIF.MEMBER_OPTIONS_LISTED',
  QUICK_TEMPLATES_LISTED: 'MANAGER.NOTIF.QUICK_TEMPLATES_LISTED',
});

export const MANAGER_NOTIFICATION_CENTER_ERRORS = Object.freeze({
  UNAUTHORIZED: {
    error: 'UNAUTHORIZED',
    errorCode: 'MANAGER.NOTIF.UNAUTHORIZED',
    messageKey: 'MANAGER.NOTIF.UNAUTHORIZED',
  },
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.NOTIF.VALIDATION_FAILED',
    messageKey: 'MANAGER.NOTIF.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.NOTIF.FORBIDDEN',
    messageKey: 'MANAGER.NOTIF.FORBIDDEN',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.NOTIF.NOT_FOUND',
    messageKey: 'MANAGER.NOTIF.NOT_FOUND',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.NOTIF.CONFLICT',
    messageKey: 'MANAGER.NOTIF.CONFLICT',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.NOTIF.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.NOTIF.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.NOTIF.TRANSACTION_FAILED',
    messageKey: 'MANAGER.NOTIF.TRANSACTION_FAILED',
  },
});
