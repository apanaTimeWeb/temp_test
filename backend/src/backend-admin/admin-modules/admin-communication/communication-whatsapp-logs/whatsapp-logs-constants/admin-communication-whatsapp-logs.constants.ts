// RESPONSIBILITY: Constants, enums, events, and error codes for WhatsApp logs.
// FLOW: AdminCommunicationWhatsappLogCreateDto | AdminCommunicationWhatsappLogsCommandController | AdminCommunicationWhatsappLogsQueryController | AdminWhatsappLogsValidationException -> admin-communication-whatsapp-logs.constants.ts

export const ADMIN_WA_LOGS_RATE_TIER = 'ADMIN_COMM_STANDARD' as const;

export const ADMIN_WA_DELIVERY_STATUS_VALUES = ['QUEUED', 'SENT', 'DELIVERED', 'FAILED'] as const;

export const ADMIN_WA_LOGS_EVENTS = {
  DISPATCHED: 'admin.communication.whatsapp_log.dispatched',
  STATUS_UPDATED: 'admin.communication.whatsapp_log.status_updated',
} as const;

export const ADMIN_WA_LOGS_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_WA_LOGS_VALIDATION_FAILED', messageKey: 'ADMIN.WA_LOGS.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_WA_LOGS_NOT_FOUND', messageKey: 'ADMIN.WA_LOGS.NOT_FOUND' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_WA_LOGS_DB_UNAVAILABLE', messageKey: 'ADMIN.WA_LOGS.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_WA_LOGS_TX_FAILED', messageKey: 'ADMIN.WA_LOGS.TRANSACTION_FAILED' },
} as const;
