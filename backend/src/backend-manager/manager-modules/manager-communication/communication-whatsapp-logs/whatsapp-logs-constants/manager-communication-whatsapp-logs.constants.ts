// RESPONSIBILITY: Constants and error codes for manager WhatsApp delivery logs.
// FLOW: ManagerCommunicationWhatsappLogsCommandController | ManagerCommunicationWhatsappLogsQueryController | ManagerCommunicationWhatsappLogsValidationException -> manager-communication-whatsapp-logs.constants.ts

export const MANAGER_WHATSAPP_LOGS_RATE_TIERS = {
  READ: 'MANAGER_COMMUNICATION_READ',
  WRITE: 'MANAGER_COMMUNICATION_WRITE',
} as const;

export const MANAGER_WHATSAPP_LOGS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_WA_LOGS_VALIDATION_FAILED',
    messageKey: 'MANAGER.WA_LOGS.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_WA_LOGS_NOT_FOUND',
    messageKey: 'MANAGER.WA_LOGS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_WA_LOGS_DB_UNAVAILABLE',
    messageKey: 'MANAGER.WA_LOGS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_WA_LOGS_TX_FAILED',
    messageKey: 'MANAGER.WA_LOGS.TRANSACTION_FAILED',
  },
} as const;
