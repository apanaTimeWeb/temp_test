// RESPONSIBILITY: Constants, enums, events, and error codes for WhatsApp templates.
// FLOW: AdminCommunicationWhatsappTemplateCreateDto | AdminCommunicationWhatsappTemplatesCommandController | AdminCommunicationWhatsappTemplatesQueryController | AdminWhatsappTemplatesValidationException -> admin-communication-whatsapp-templates.constants.ts

export const ADMIN_WA_TEMPLATES_RATE_TIER = 'ADMIN_COMM_STANDARD' as const;

export const ADMIN_WA_DISPATCH_MODE_VALUES = ['AUTO_API_SINGLE', 'MANUAL_FREE_WEB'] as const;

export const ADMIN_WA_TEMPLATES_EVENTS = {
  CREATED: 'admin.communication.whatsapp_template.created',
  UPDATED: 'admin.communication.whatsapp_template.updated',
  DELETED: 'admin.communication.whatsapp_template.deleted',
} as const;

export const ADMIN_WA_TEMPLATES_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_WA_TPL_VALIDATION_FAILED', messageKey: 'ADMIN.WA_TPL.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_WA_TPL_NOT_FOUND', messageKey: 'ADMIN.WA_TPL.NOT_FOUND' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN_WA_TPL_CONFLICT', messageKey: 'ADMIN.WA_TPL.CONFLICT' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_WA_TPL_DB_UNAVAILABLE', messageKey: 'ADMIN.WA_TPL.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_WA_TPL_TX_FAILED', messageKey: 'ADMIN.WA_TPL.TRANSACTION_FAILED' },
} as const;
