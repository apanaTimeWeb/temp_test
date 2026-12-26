// RESPONSIBILITY: Constants, registered events, enum sets, and dotted error codes for help & support.
// FLOW: controllers | services | repositories | exceptions -> manager-settings-help-support.constants.ts

export const MANAGER_HELP_SUPPORT_RATE_TIERS = {
  READ: 'MANAGER_SETTINGS_READ',
  WRITE: 'MANAGER_SETTINGS_WRITE',
} as const;

export const MANAGER_HELP_SUPPORT_EVENTS = {
  TICKET_CREATED: 'ADMIN.SETTINGS_SUPPORT.TICKET_CREATED',
  TICKET_REPLIED: 'ADMIN.SETTINGS_SUPPORT.TICKET_REPLIED',
  TICKET_CLOSED: 'ADMIN.SETTINGS_SUPPORT.TICKET_CLOSED',
  TICKET_REOPENED: 'ADMIN.SETTINGS_SUPPORT.TICKET_REOPENED',
} as const;

export const MANAGER_SUPPORT_TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;
export type ManagerSupportTicketStatus = (typeof MANAGER_SUPPORT_TICKET_STATUSES)[number];

export const MANAGER_SUPPORT_TICKET_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type ManagerSupportTicketPriority = (typeof MANAGER_SUPPORT_TICKET_PRIORITIES)[number];

export const MANAGER_HELP_SUPPORT_DEFAULT_TIMEZONE = 'Asia/Kolkata';

export const MANAGER_HELP_SUPPORT_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.SUPPORT.VALIDATION_FAILED',
    messageKey: 'MANAGER.SUPPORT.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.SUPPORT.FORBIDDEN',
    messageKey: 'MANAGER.SUPPORT.FORBIDDEN',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.SUPPORT.CONFLICT',
    messageKey: 'MANAGER.SUPPORT.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.SUPPORT.NOT_FOUND',
    messageKey: 'MANAGER.SUPPORT.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.SUPPORT.DB_UNAVAILABLE',
    messageKey: 'MANAGER.SUPPORT.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.SUPPORT.TX_FAILED',
    messageKey: 'MANAGER.SUPPORT.TRANSACTION_FAILED',
  },
} as const;
