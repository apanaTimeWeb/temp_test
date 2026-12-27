// RESPONSIBILITY: Constants, enums, messages, and typed error metadata for admin assets maintenance viewer.
// FLOW: controllers | dto | exceptions | mappers | repositories | services -> admin-assets-maintenance.constants.ts

export const ADMIN_ASSETS_MAINTENANCE_RATE_TIER = 'ADMIN_ASSETS_STANDARD' as const;
export const ADMIN_ASSETS_MAINTENANCE_DEFAULT_CURRENCY = 'INR' as const;
export const ADMIN_ASSETS_MAINTENANCE_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ADMIN_MAINTENANCE_STATUS_VALUES = [
  'PENDING',
  'OPEN',
  'IN_PROGRESS',
  'COMPLETED',
] as const;

export const ADMIN_MAINTENANCE_PRIORITY_VALUES = [
  'ROUTINE',
  'URGENT',
  'EMERGENCY',
] as const;

export const ADMIN_MAINTENANCE_TYPE_VALUES = [
  'PREVENTIVE',
  'BREAKDOWN',
  'INSPECTION',
] as const;

export const ADMIN_MAINTENANCE_EXPENSE_SOURCE_VALUES = [
  'PETTY_CASH',
  'BANK_DIRECT',
] as const;

export const ADMIN_ASSETS_MAINTENANCE_MESSAGES = {
  LISTED: 'ADMIN.ASSETS_MAINTENANCE.LISTED',
  KPIS_RETRIEVED: 'ADMIN.ASSETS_MAINTENANCE.KPIS_RETRIEVED',
} as const;

export const ADMIN_ASSETS_MAINTENANCE_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'ADMIN_ASSETS_MAINTENANCE_VALIDATION_FAILED',
    messageKey: 'ADMIN.ASSETS_MAINTENANCE.VALIDATION_FAILED',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ADMIN_ASSETS_MAINTENANCE_DB_UNAVAILABLE',
    messageKey: 'ADMIN.ASSETS_MAINTENANCE.DATABASE_UNAVAILABLE',
  },
  QUERY_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ADMIN_ASSETS_MAINTENANCE_QUERY_FAILED',
    messageKey: 'ADMIN.ASSETS_MAINTENANCE.QUERY_FAILED',
  },
} as const;
