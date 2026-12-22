// RESPONSIBILITY: Constants, registered events, and dotted error codes for manager branch settings info.
// FLOW: controllers | services | repositories | exceptions -> manager-settings-branch-info.constants.ts

export const MANAGER_BRANCH_INFO_RATE_TIERS = {
  READ: 'MANAGER_SETTINGS_READ',
  WRITE: 'MANAGER_SETTINGS_WRITE',
} as const;

export const MANAGER_BRANCH_INFO_EVENTS = {
  UPDATED: 'ADMIN.SETTINGS_BRANCHES.UPDATED',
} as const;

export const MANAGER_BRANCH_INFO_DEFAULT_TIMEZONE = 'Asia/Kolkata';

export const MANAGER_BRANCH_INFO_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER.BRANCH_INFO.VALIDATION_FAILED',
    messageKey: 'MANAGER.BRANCH_INFO.VALIDATION_FAILED',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'MANAGER.BRANCH_INFO.FORBIDDEN',
    messageKey: 'MANAGER.BRANCH_INFO.FORBIDDEN',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER.BRANCH_INFO.CONFLICT',
    messageKey: 'MANAGER.BRANCH_INFO.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER.BRANCH_INFO.NOT_FOUND',
    messageKey: 'MANAGER.BRANCH_INFO.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER.BRANCH_INFO.DB_UNAVAILABLE',
    messageKey: 'MANAGER.BRANCH_INFO.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER.BRANCH_INFO.TX_FAILED',
    messageKey: 'MANAGER.BRANCH_INFO.TRANSACTION_FAILED',
  },
} as const;
