// RESPONSIBILITY: Constants, limits, and dotted Rule 64 keys for manager member ID card generator.
// FLOW: controllers | services | repositories | exceptions -> manager-members-id-card-generator.constants.ts

export const MANAGER_ID_CARD_RATE_TIERS = Object.freeze({
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
});

export const MANAGER_ID_CARD_LIMITS = Object.freeze({
  LIST_LIMIT_MAX: 100,
  CANDIDATES_MAX: 300,
  TEMPLATE_CODE_MAX: 40,
  CARD_NUMBER_MAX: 40,
  QR_PAYLOAD_MAX: 255,
  DEFAULT_TEMPLATE: 'STANDARD_QR',
});

// Registered in src/core/event-registry.constants.ts (ADMIN_DOMAIN_EVENT_TYPES).
export const MANAGER_ID_CARD_EVENTS = Object.freeze({
  GENERATED: 'MEMBER.ID_CARD.GENERATED',
  PRINTED: 'MEMBER.ID_CARD.PRINTED',
});

export const MANAGER_ID_CARD_MESSAGES = Object.freeze({
  LISTED: 'MANAGER.ID_CARD.LISTED',
  CANDIDATES_LISTED: 'MANAGER.ID_CARD.CANDIDATES_LISTED',
  CANDIDATE_LOADED: 'MANAGER.ID_CARD.CANDIDATE_LOADED',
  GENERATED: 'MANAGER.ID_CARD.GENERATED',
  PRINTED: 'MANAGER.ID_CARD.PRINTED',
});

export const MANAGER_ID_CARD_ERRORS = Object.freeze({
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.ID_CARD.VALIDATION_FAILED',
    messageKey: 'MANAGER.ID_CARD.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.ID_CARD.FORBIDDEN',
    messageKey: 'MANAGER.ID_CARD.FORBIDDEN',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.ID_CARD.CONFLICT',
    messageKey: 'MANAGER.ID_CARD.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.ID_CARD.NOT_FOUND',
    messageKey: 'MANAGER.ID_CARD.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.ID_CARD.DATABASE_UNAVAILABLE',
    messageKey: 'MANAGER.ID_CARD.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.ID_CARD.TRANSACTION_FAILED',
    messageKey: 'MANAGER.ID_CARD.TRANSACTION_FAILED',
  },
});
