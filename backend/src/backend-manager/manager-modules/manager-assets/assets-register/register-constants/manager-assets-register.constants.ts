// RESPONSIBILITY: Constants, PG-aligned enums, legacy status aliases, events, and Rule 64 error codes for manager assets register.
// FLOW: controllers | dto | exceptions | repositories | services -> manager-assets-register.constants.ts

export const MANAGER_ASSETS_REGISTER_RATE_TIERS = {
  READ: 'MANAGER_ASSETS_READ',
  WRITE: 'MANAGER_ASSETS_WRITE',
  EXPORT: 'MANAGER_ASSETS_EXPORT',
} as const;

export const MANAGER_ASSETS_REGISTER_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_ASSETS_REGISTER_DEFAULT_CURRENCY = 'INR';
export const MANAGER_ASSETS_REGISTER_DEFAULT_LOCATION = 'Main Reading Hall';
export const MANAGER_ASSETS_REGISTER_DEFAULT_VENDOR = 'Direct Purchase';
export const MANAGER_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION = 1;

export const MANAGER_ASSETS_REGISTER_MAX_COST_MINOR = 100_000_000_000;
export const MANAGER_ASSETS_REGISTER_MAX_EXPORT_ROWS = 1000;
export const MANAGER_ASSETS_REGISTER_EXPORT_PAGE_SIZE = 100;

export const MANAGER_ASSETS_REGISTER_LIMITS = {
  NAME_MAX: 120,
  CATEGORY_MAX: 64,
  LOCATION_MAX: 120,
  VENDOR_NAME_MAX: 120,
  SERIAL_NUMBER_MAX: 100,
  NOTES_MAX: 500,
} as const;

export enum ManagerAssetRegisterStatus {
  ACTIVE = 'ACTIVE',
  OPERATIONAL = 'OPERATIONAL',
  UNDER_REPAIR = 'UNDER_REPAIR',
  MAINTENANCE_REQUIRED = 'MAINTENANCE_REQUIRED',
  RETIRED = 'RETIRED',
  DISPOSED = 'DISPOSED',
}

export const MANAGER_ASSET_REGISTER_STATUS_INPUTS = [
  'ACTIVE',
  'WORKING',
  'OPERATIONAL',
  'MAINTENANCE',
  'UNDER_MAINTENANCE',
  'NEEDS_REPAIR',
  'UNDER_REPAIR',
  'MAINTENANCE_REQUIRED',
  'RETIRED',
  'DISPOSED',
] as const;

export type ManagerAssetRegisterStatusInput = (typeof MANAGER_ASSET_REGISTER_STATUS_INPUTS)[number];

export const MANAGER_ASSET_REGISTER_STATUS_MAP: Readonly<Record<ManagerAssetRegisterStatusInput, ManagerAssetRegisterStatus>> = {
  ACTIVE: ManagerAssetRegisterStatus.ACTIVE,
  WORKING: ManagerAssetRegisterStatus.OPERATIONAL,
  OPERATIONAL: ManagerAssetRegisterStatus.OPERATIONAL,
  MAINTENANCE: ManagerAssetRegisterStatus.UNDER_REPAIR,
  UNDER_MAINTENANCE: ManagerAssetRegisterStatus.UNDER_REPAIR,
  NEEDS_REPAIR: ManagerAssetRegisterStatus.UNDER_REPAIR,
  UNDER_REPAIR: ManagerAssetRegisterStatus.UNDER_REPAIR,
  MAINTENANCE_REQUIRED: ManagerAssetRegisterStatus.MAINTENANCE_REQUIRED,
  RETIRED: ManagerAssetRegisterStatus.RETIRED,
  DISPOSED: ManagerAssetRegisterStatus.DISPOSED,
};

export const MANAGER_ASSETS_REGISTER_EVENTS = {
  CREATED: 'ASSETS.REGISTER.CREATED',
  UPDATED: 'ASSETS.REGISTER.UPDATED',
  DELETED: 'ASSETS.REGISTER.DELETED',
} as const;

export const MANAGER_ASSET_CATEGORY_VALUES = [
  'AC_HVAC',
  'INVERTER_POWER',
  'FURNITURE',
  'WATER_PURIFIER',
  'CCTV_SECURITY',
  'NETWORK_HARDWARE',
  'ELECTRONICS',
  'OTHER',
] as const;

export const MANAGER_ASSETS_REGISTER_MESSAGES = {
  LISTED: 'Assets loaded successfully.',
  KPIS_RETRIEVED: 'Asset register KPIs loaded successfully.',
  EXPORTED: 'Assets CSV exported successfully.',
  CREATED: 'Asset registered successfully.',
  UPDATED: 'Asset updated successfully.',
  DELETED: 'Asset soft-deleted successfully.',
} as const;

export const MANAGER_ASSETS_REGISTER_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'ASSETS.REGISTER.VALIDATION_FAILED',
    message: 'Invalid asset register request parameters.',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ASSETS.REGISTER.FORBIDDEN',
    message: 'You do not have permission to access this branch asset register.',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ASSETS.REGISTER.NOT_FOUND',
    message: 'Asset or branch was not found in tenant scope.',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ASSETS.REGISTER.CONFLICT',
    message: 'A conflicting asset record already exists.',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ASSETS.REGISTER.DATABASE_UNAVAILABLE',
    message: 'Database service is temporarily unavailable.',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ASSETS.REGISTER.TRANSACTION_FAILED',
    message: 'Unable to process asset register request right now.',
  },
} as const;
