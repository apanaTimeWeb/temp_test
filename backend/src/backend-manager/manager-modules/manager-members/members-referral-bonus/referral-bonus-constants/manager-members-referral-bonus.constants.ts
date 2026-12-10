// RESPONSIBILITY: Constants, events, and error codes for manager members referral bonus.
// FLOW: ManagerMembersReferralBonusCommandController | ManagerMembersReferralBonusQueryController | ManagerMembersReferralBonusValidationException -> manager-members-referral-bonus.constants.ts

export const MANAGER_MEMBERS_REFERRAL_BONUS_RATE_TIERS = {
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
} as const;

export const MANAGER_MEMBERS_REFERRAL_BONUS_EVENTS = {
  CREATED: 'manager.members.referral_bonus.created',
  APPROVED: 'manager.members.referral_bonus.approved',
} as const;

export const MANAGER_MEMBERS_REFERRAL_BONUS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_REFERRAL_BONUS_VALIDATION_FAILED',
    messageKey: 'MANAGER.REFERRAL_BONUS.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_REFERRAL_BONUS_NOT_FOUND',
    messageKey: 'MANAGER.REFERRAL_BONUS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_REFERRAL_BONUS_DB_UNAVAILABLE',
    messageKey: 'MANAGER.REFERRAL_BONUS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_REFERRAL_BONUS_TX_FAILED',
    messageKey: 'MANAGER.REFERRAL_BONUS.TRANSACTION_FAILED',
  },
} as const;
