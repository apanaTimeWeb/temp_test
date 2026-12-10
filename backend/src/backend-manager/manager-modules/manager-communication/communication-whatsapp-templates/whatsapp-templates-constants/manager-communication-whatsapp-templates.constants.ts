// RESPONSIBILITY: Constants and error codes for manager WhatsApp templates.
// FLOW: ManagerCommunicationWhatsappTemplatesQueryController | ManagerCommunicationWhatsappTemplatesValidationException -> manager-communication-whatsapp-templates.constants.ts

export const MANAGER_WHATSAPP_TEMPLATES_RATE_TIER = 'MANAGER_COMMUNICATION_READ' as const;

export const MANAGER_WHATSAPP_TEMPLATES_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_WA_TPL_VALIDATION_FAILED',
    messageKey: 'MANAGER.WA_TPL.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_WA_TPL_NOT_FOUND',
    messageKey: 'MANAGER.WA_TPL.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_WA_TPL_DB_UNAVAILABLE',
    messageKey: 'MANAGER.WA_TPL.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_WA_TPL_TX_FAILED',
    messageKey: 'MANAGER.WA_TPL.TRANSACTION_FAILED',
  },
} as const;
