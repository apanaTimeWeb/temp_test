// RESPONSIBILITY: Constants, status allowlists, registered events, limits, and error/message keys for WhatsApp logs.
// FLOW: controllers | services | repositories | exceptions -> manager-communication-whatsapp-logs.constants.ts

export const MANAGER_WHATSAPP_LOGS_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_COMMUNICATION_READ',
  WRITE: 'MANAGER_COMMUNICATION_WRITE',
});

export const MANAGER_WHATSAPP_LOG_STATUSES = ['QUEUED', 'SENT', 'DELIVERED', 'READ', 'FAILED'] as const;
export type ManagerWhatsappLogStatus = (typeof MANAGER_WHATSAPP_LOG_STATUSES)[number];

export const MANAGER_WHATSAPP_LOG_STATUS_ALIASES: Readonly<Record<string, ManagerWhatsappLogStatus>> = Object.freeze({
  QUEUED: 'QUEUED',
  PENDING: 'QUEUED',
  SENT: 'SENT',
  DELIVERED: 'DELIVERED',
  READ: 'READ',
  FAILED: 'FAILED',
  ERROR: 'FAILED',
});

export const MANAGER_WHATSAPP_LOGS_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  CSV_MAX_ROWS: 1000,
  CSV_PAGE_SIZE: 100,
  SEARCH_MAX: 100,
  STATUS_MAX: 32,
});

export const MANAGER_WHATSAPP_LOGS_EVENTS = Object.freeze({
  DISPATCHED: 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
});

export const MANAGER_WHATSAPP_LOGS_MESSAGES = Object.freeze({
  LISTED: 'MANAGER.WA_LOGS.LISTED',
  EXPORTED: 'MANAGER.WA_LOGS.EXPORTED',
  QUEUED: 'MANAGER.WA_LOGS.QUEUED',
});

export const MANAGER_WHATSAPP_LOGS_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.WA_LOGS.VALIDATION_FAILED',
    messageKey: 'MANAGER.WA_LOGS.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.WA_LOGS.FORBIDDEN',
    messageKey: 'MANAGER.WA_LOGS.FORBIDDEN',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.WA_LOGS.NOT_FOUND',
    messageKey: 'MANAGER.WA_LOGS.NOT_FOUND',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.WA_LOGS.CONFLICT',
    messageKey: 'MANAGER.WA_LOGS.CONFLICT',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.WA_LOGS.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.WA_LOGS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.WA_LOGS.TRANSACTION_FAILED',
    messageKey: 'MANAGER.WA_LOGS.TRANSACTION_FAILED',
  },
});
