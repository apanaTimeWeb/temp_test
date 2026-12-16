// RESPONSIBILITY: Constants, events, and error codes for manager asset maintenance logs.
// FLOW: ManagerAssetsMaintenanceCommandController | ManagerAssetsMaintenanceQueryController | ManagerAssetsMaintenanceQueryDto | ManagerAssetsMaintenanceValidationException -> manager-assets-maintenance.constants.ts

export const MANAGER_ASSETS_MAINTENANCE_RATE_TIERS = {
  READ: 'MANAGER_ASSETS_READ',
  WRITE: 'MANAGER_ASSETS_WRITE',
} as const;

export const MANAGER_ASSET_MAINTENANCE_STATUSES = ['PENDING', 'OPEN', 'IN_PROGRESS', 'COMPLETED'] as const;

export const MANAGER_ASSETS_MAINTENANCE_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_ASSET_MAINT_VALIDATION_FAILED',
    messageKey: 'MANAGER.ASSET_MAINT.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_ASSET_MAINT_NOT_FOUND',
    messageKey: 'MANAGER.ASSET_MAINT.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_ASSET_MAINT_DB_UNAVAILABLE',
    messageKey: 'MANAGER.ASSET_MAINT.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_ASSET_MAINT_TX_FAILED',
    messageKey: 'MANAGER.ASSET_MAINT.TRANSACTION_FAILED',
  },
} as const;
