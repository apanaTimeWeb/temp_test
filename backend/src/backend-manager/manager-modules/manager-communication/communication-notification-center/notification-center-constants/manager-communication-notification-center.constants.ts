// RESPONSIBILITY: Constants and error codes for manager notification center.
// FLOW: ManagerCommunicationNotificationCenterCommandController | ManagerCommunicationNotificationCenterQueryController | ManagerCommunicationNotificationValidationException -> manager-communication-notification-center.constants.ts

export const MANAGER_NOTIFICATION_CENTER_RATE_TIERS = {
  READ: 'MANAGER_COMMUNICATION_READ',
  WRITE: 'MANAGER_COMMUNICATION_WRITE',
} as const;

export const MANAGER_NOTIFICATION_CENTER_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_NOTIF_VALIDATION_FAILED',
    messageKey: 'MANAGER.NOTIF.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_NOTIF_NOT_FOUND',
    messageKey: 'MANAGER.NOTIF.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_NOTIF_DB_UNAVAILABLE',
    messageKey: 'MANAGER.NOTIF.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_NOTIF_TX_FAILED',
    messageKey: 'MANAGER.NOTIF.TRANSACTION_FAILED',
  },
} as const;
