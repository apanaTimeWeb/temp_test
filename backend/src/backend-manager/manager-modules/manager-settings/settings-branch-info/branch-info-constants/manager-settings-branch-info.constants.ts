// RESPONSIBILITY: Constants and error codes for manager branch settings info.
// FLOW: ManagerSettingsBranchInfoCommandController | ManagerSettingsBranchInfoQueryController | ManagerSettingsBranchInfoValidationException -> manager-settings-branch-info.constants.ts

export const MANAGER_BRANCH_INFO_RATE_TIERS = {
  READ: 'MANAGER_SETTINGS_READ',
  WRITE: 'MANAGER_SETTINGS_WRITE',
} as const;

export const MANAGER_BRANCH_INFO_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_BRANCH_INFO_VALIDATION_FAILED',
    messageKey: 'MANAGER.BRANCH_INFO.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_BRANCH_INFO_NOT_FOUND',
    messageKey: 'MANAGER.BRANCH_INFO.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_BRANCH_INFO_DB_UNAVAILABLE',
    messageKey: 'MANAGER.BRANCH_INFO.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_BRANCH_INFO_TX_FAILED',
    messageKey: 'MANAGER.BRANCH_INFO.TRANSACTION_FAILED',
  },
} as const;
