// RESPONSIBILITY: Constants, enums, rate tiers, canonical events, and error codes for manager asset maintenance logs (Rules 5, 50, 64, 95).
// FLOW: assets-maintenance controllers | services | repositories | exceptions | dto -> manager-assets-maintenance.constants.ts

export enum ManagerAssetMaintenanceStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export const MANAGER_ASSET_MAINTENANCE_STATUSES = ['PENDING', 'OPEN', 'IN_PROGRESS', 'COMPLETED'] as const;
export type ManagerAssetMaintenanceStatusInput = (typeof MANAGER_ASSET_MAINTENANCE_STATUSES)[number];

export const MANAGER_ASSET_MAINTENANCE_EXPENSE_MODES = ['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'BANK'] as const;
export type ManagerAssetMaintenanceExpenseModeInput = (typeof MANAGER_ASSET_MAINTENANCE_EXPENSE_MODES)[number];
export type ManagerAssetMaintenancePgExpenseMode = 'CASH' | 'UPI' | 'CARD' | 'BANK';

export const MANAGER_ASSET_MAINTENANCE_STATUS_MAP: Readonly<Record<ManagerAssetMaintenanceStatusInput, ManagerAssetMaintenanceStatus>> = {
  PENDING: ManagerAssetMaintenanceStatus.PENDING,
  OPEN: ManagerAssetMaintenanceStatus.PENDING,
  IN_PROGRESS: ManagerAssetMaintenanceStatus.IN_PROGRESS,
  COMPLETED: ManagerAssetMaintenanceStatus.COMPLETED,
};

/** Exact live PostgreSQL enum values on public.admin_assets_status_enum. */
export const MANAGER_ASSET_STATUS_UNDER_REPAIR = 'UNDER_REPAIR';
export const MANAGER_ASSET_STATUS_OPERATIONAL = 'OPERATIONAL';
export const MANAGER_ASSET_TERMINAL_STATUSES = new Set(['RETIRED', 'DISPOSED']);

export const MANAGER_ASSETS_MAINTENANCE_DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const MANAGER_ASSETS_MAINTENANCE_DEFAULT_CURRENCY = 'INR';
export const MANAGER_ASSETS_MAINTENANCE_MAX_EXPORT_ROWS = 1000;
export const MANAGER_ASSETS_MAINTENANCE_EXPORT_PAGE_SIZE = 100;
export const MANAGER_ASSETS_MAINTENANCE_OUTBOX_SCHEMA_VERSION = 1;
export const MANAGER_ASSETS_MAINTENANCE_ISSUE_MAX_LEN = 255;
export const MANAGER_ASSETS_MAINTENANCE_MAX_COST_MINOR = 1_000_000_000;

export const MANAGER_ASSETS_MAINTENANCE_RATE_TIERS = {
  READ: 'MANAGER_ASSETS_READ',
  WRITE: 'MANAGER_ASSETS_WRITE',
  EXPORT: 'MANAGER_ASSETS_EXPORT',
} as const;

/** Registered canonical Rule 50 event matching src/core/event-registry.constants.ts. */
export const MANAGER_ASSETS_MAINTENANCE_EVENTS = {
  ASSET_UPDATED: 'ASSETS.REGISTER.UPDATED',
  EXPENSE_CREATED: 'ACCOUNTING.EXPENSE.CREATED',
} as const;

export const MANAGER_ASSETS_MAINTENANCE_MESSAGES = {
  LISTED: 'Asset maintenance logs loaded successfully.',
  KPIS_RETRIEVED: 'Asset maintenance KPIs loaded successfully.',
  OPTIONS_LISTED: 'Asset options loaded successfully.',
  EXPORTED: 'Asset maintenance CSV exported successfully.',
  CREATED: 'Asset maintenance ticket created successfully.',
  UPDATED: 'Asset maintenance status updated successfully.',
  DELETED: 'Asset maintenance ticket deleted successfully.',
} as const;

export const MANAGER_ASSETS_MAINTENANCE_ERRORS = {
  VALIDATION_FAILED: {
    error: 'VALIDATION_ERROR',
    errorCode: 'ASSETS.MAINTENANCE.VALIDATION_FAILED',
    messageKey: 'errors.manager_assets_maintenance.validationFailed',
  },
  FORBIDDEN: {
    error: 'FORBIDDEN',
    errorCode: 'ASSETS.MAINTENANCE.FORBIDDEN',
    messageKey: 'errors.manager_assets_maintenance.forbidden',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'ASSETS.MAINTENANCE.NOT_FOUND',
    messageKey: 'errors.manager_assets_maintenance.notFound',
  },
  ALREADY_COMPLETED: {
    error: 'CONFLICT',
    errorCode: 'ASSETS.MAINTENANCE.ALREADY_COMPLETED',
    messageKey: 'errors.manager_assets_maintenance.alreadyCompleted',
  },
  ASSET_TERMINAL: {
    error: 'CONFLICT',
    errorCode: 'ASSETS.MAINTENANCE.ASSET_TERMINAL',
    messageKey: 'errors.manager_assets_maintenance.assetTerminal',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'ASSETS.MAINTENANCE.CONFLICT',
    messageKey: 'errors.manager_assets_maintenance.conflict',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'ASSETS.MAINTENANCE.DB_UNAVAILABLE',
    messageKey: 'errors.manager_assets_maintenance.databaseUnavailable',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'ASSETS.MAINTENANCE.TX_FAILED',
    messageKey: 'errors.manager_assets_maintenance.transactionFailed',
  },
} as const;
