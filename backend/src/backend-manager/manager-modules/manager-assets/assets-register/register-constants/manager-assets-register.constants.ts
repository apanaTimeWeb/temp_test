// RESPONSIBILITY: Constants, events, and error codes for manager assets register.
// FLOW: ManagerAssetsRegisterCommandController | ManagerAssetsRegisterQueryController | ManagerAssetsRegisterValidationException -> manager-assets-register.constants.ts

export const MANAGER_ASSETS_REGISTER_RATE_TIERS = {
  READ: 'MANAGER_ASSETS_READ',
  WRITE: 'MANAGER_ASSETS_WRITE',
} as const;

export const MANAGER_ASSETS_REGISTER_EVENTS = {
  CREATED: 'manager.assets.register.created',
  UPDATED: 'manager.assets.register.updated',
  DELETED: 'manager.assets.register.deleted',
} as const;

export const MANAGER_ASSETS_REGISTER_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_ASSETS_REG_VALIDATION_FAILED',
    messageKey: 'MANAGER.ASSETS_REG.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_ASSETS_REG_NOT_FOUND',
    messageKey: 'MANAGER.ASSETS_REG.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_ASSETS_REG_DB_UNAVAILABLE',
    messageKey: 'MANAGER.ASSETS_REG.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_ASSETS_REG_TX_FAILED',
    messageKey: 'MANAGER.ASSETS_REG.TRANSACTION_FAILED',
  },
} as const;
