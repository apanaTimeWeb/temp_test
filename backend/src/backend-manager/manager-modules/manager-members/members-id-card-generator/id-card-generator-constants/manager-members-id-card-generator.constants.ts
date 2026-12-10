// RESPONSIBILITY: Constants, events, and error codes for manager member ID card generator.
// FLOW: ManagerMembersIdCardGeneratorCommandController | ManagerMembersIdCardGeneratorQueryController | ManagerMembersIdCardValidationException -> manager-members-id-card-generator.constants.ts

export const MANAGER_ID_CARD_RATE_TIERS = {
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
} as const;

export const MANAGER_ID_CARD_EVENTS = {
  GENERATED: 'manager.members.id_card.generated',
  PRINTED: 'manager.members.id_card.printed',
} as const;

export const MANAGER_ID_CARD_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_ID_CARD_VALIDATION_FAILED',
    messageKey: 'MANAGER.ID_CARD.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_ID_CARD_NOT_FOUND',
    messageKey: 'MANAGER.ID_CARD.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_ID_CARD_DB_UNAVAILABLE',
    messageKey: 'MANAGER.ID_CARD.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_ID_CARD_TX_FAILED',
    messageKey: 'MANAGER.ID_CARD.TRANSACTION_FAILED',
  },
} as const;
