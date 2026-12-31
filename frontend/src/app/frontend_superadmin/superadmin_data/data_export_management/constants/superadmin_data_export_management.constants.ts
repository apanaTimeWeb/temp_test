// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/constants/superadmin_data_export_management.constants.ts
/**
 * @file superadmin_data_export_management.constants.ts
 * @description Constants for Tenant Export, Branch Export, honest format specifications, and lifecycle states.
 */

export const EXPORT_SCOPES = {
  TENANT: 'TENANT',
  BRANCH: 'BRANCH',
} as const;

export const EXPORT_FORMATS = {
  XLSX: 'XLSX',
  ZIP: 'ZIP',
  CSV: 'CSV',
  JSON: 'JSON',
} as const;

export const EXPORT_STATUS = {
  QUEUED: 'QUEUED',
  PROCESSING: 'PROCESSING',
  READY: 'READY',
  CANCELLED: 'CANCELLED',
  FAILED: 'FAILED',
  EXPIRED: 'EXPIRED',
} as const;

export const EXPORT_DATA_ENTITIES = [
  { id: 'members', labelKey: 'entity_members', defaultChecked: true },
  { id: 'seats', labelKey: 'entity_seats', defaultChecked: true },
  { id: 'lockers', labelKey: 'entity_lockers', defaultChecked: true },
  { id: 'payments', labelKey: 'entity_payments', defaultChecked: true },
  { id: 'shifts', labelKey: 'entity_shifts', defaultChecked: false },
  { id: 'audit_logs', labelKey: 'entity_audit_logs', defaultChecked: false },
] as const;

export const DEFAULT_EXPORT_ENTITIES = ['members', 'seats', 'lockers', 'payments'] as const;

export const EXPORT_TTL_DAYS = 7;
