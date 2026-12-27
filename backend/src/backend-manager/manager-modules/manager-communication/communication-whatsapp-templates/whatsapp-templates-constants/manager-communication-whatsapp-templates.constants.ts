// RESPONSIBILITY: Constants, rate tiers, dispatch modes, registered events, limits, and error/message keys for WhatsApp templates.
// FLOW: controllers | services | repositories | exceptions -> manager-communication-whatsapp-templates.constants.ts

export const MANAGER_WHATSAPP_TEMPLATES_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_COMMUNICATION_READ',
  WRITE: 'MANAGER_COMMUNICATION_WRITE',
});

export const MANAGER_WHATSAPP_TEMPLATE_DISPATCH_MODES = ['AUTO_API_SINGLE', 'MANUAL_FREE_WEB'] as const;
export type ManagerWhatsappTemplateDispatchMode = (typeof MANAGER_WHATSAPP_TEMPLATE_DISPATCH_MODES)[number];

export const MANAGER_WHATSAPP_TEMPLATES_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  CATEGORY_MAX: 64,
  SEARCH_MAX: 100,
  TITLE_MAX: 120,
  BODY_MAX: 1024,
  RENDERED_MAX: 1024,
  STUDENT_NAME_MAX: 120,
  AMOUNT_MAX: 32,
});

export const MANAGER_WHATSAPP_TEMPLATES_EVENTS = Object.freeze({
  UPDATED: 'COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED',
  LOG_DISPATCHED: 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
});

export const MANAGER_WHATSAPP_TEMPLATES_MESSAGES = Object.freeze({
  LISTED: 'MANAGER.WA_TPL.LISTED',
  PREVIEWED: 'MANAGER.WA_TPL.PREVIEWED',
  UPDATED: 'MANAGER.WA_TPL.UPDATED',
  RESET: 'MANAGER.WA_TPL.RESET',
  TEST_QUEUED: 'MANAGER.WA_TPL.TEST_QUEUED',
});

/** Module-local canonical starter WhatsApp template bodies for Admin/Owner Reset-to-Default. */
export const MANAGER_WHATSAPP_TEMPLATE_DEFAULTS: Readonly<Record<string, string>> = Object.freeze({
  welcome: 'Welcome to {libraryname}, {name}! Your {planname} membership is active on seat {seat}. Valid until {duedate}.',
  fee_reminder: 'Hi {name}, your pending fee of {amount} at {libraryname} is due on {duedate}. Please clear it to keep your seat active.',
  renewal: 'Hi {name}, your {planname} plan at {libraryname} expires on {duedate}. Renew early to retain seat {seat}.',
  receipt: 'Thank you {name}! We received {amount} for your {planname} plan at {libraryname}. Seat: {seat}. Next due: {duedate}.',
  notice: 'Important update from {libraryname}: Hello {name}, please check the notice board for the latest library timing or holiday update.',
  absentee: 'Hello from {libraryname}. {name} (Seat {seat}) has not checked in for the scheduled shift today. Please confirm if everything is fine.',
  ptp: 'Hi {name}, friendly reminder about your promised payment of {amount} at {libraryname} due by {duedate}.',
});

export const MANAGER_WHATSAPP_TEMPLATES_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.WA_TPL.VALIDATION_FAILED',
    messageKey: 'MANAGER.WA_TPL.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.WA_TPL.FORBIDDEN',
    messageKey: 'MANAGER.WA_TPL.FORBIDDEN',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.WA_TPL.NOT_FOUND',
    messageKey: 'MANAGER.WA_TPL.NOT_FOUND',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.WA_TPL.CONFLICT',
    messageKey: 'MANAGER.WA_TPL.CONFLICT',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.WA_TPL.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.WA_TPL.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.WA_TPL.TRANSACTION_FAILED',
    messageKey: 'MANAGER.WA_TPL.TRANSACTION_FAILED',
  },
});
