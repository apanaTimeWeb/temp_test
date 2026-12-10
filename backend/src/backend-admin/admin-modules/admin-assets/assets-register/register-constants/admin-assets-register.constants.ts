// RESPONSIBILITY: Constants, enums, events, and error codes for assets register.
// FLOW: AdminAssetsRegisterCommandController | AdminAssetsRegisterCreateDto | AdminAssetsRegisterQueryController | AdminAssetsRegisterUpdateAmcDto | +2 more -> admin-assets-register.constants.ts

export const ADMIN_ASSETS_REGISTER_RATE_TIER = 'ADMIN_ASSETS_STANDARD' as const;

export const ADMIN_ASSET_CATEGORY_VALUES = [
  'AC_HVAC',
  'INVERTER_POWER',
  'FURNITURE',
  'WATER_PURIFIER',
  'CCTV_SECURITY',
  'NETWORK_HARDWARE',
  'ELECTRONICS',
  'OTHER',
] as const;

export const ADMIN_ASSET_STATUS_VALUES = [
  'OPERATIONAL',
  'MAINTENANCE_REQUIRED',
  'UNDER_REPAIR',
  'DISPOSED',
] as const;

export const ADMIN_ASSET_AMC_STATUS_VALUES = [
  'ACTIVE_AMC',
  'UNDER_WARRANTY',
  'EXPIRED_NO_AMC',
  'NOT_APPLICABLE',
] as const;

export const ADMIN_ASSETS_REGISTER_EVENTS = {
  CREATED: 'admin.assets.created',
  UPDATED: 'admin.assets.updated',
  AMC_UPDATED: 'admin.assets.amc_updated',
  DELETED: 'admin.assets.deleted',
} as const;

export const ADMIN_ASSETS_REGISTER_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_ASSETS_VALIDATION_FAILED', messageKey: 'ADMIN.ASSETS.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_ASSETS_NOT_FOUND', messageKey: 'ADMIN.ASSETS.NOT_FOUND' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN_ASSETS_CONFLICT', messageKey: 'ADMIN.ASSETS.CONFLICT' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_ASSETS_DB_UNAVAILABLE', messageKey: 'ADMIN.ASSETS.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_ASSETS_TX_FAILED', messageKey: 'ADMIN.ASSETS.TRANSACTION_FAILED' },
} as const;
