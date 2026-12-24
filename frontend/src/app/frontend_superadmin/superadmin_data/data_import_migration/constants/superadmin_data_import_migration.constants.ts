// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/constants/superadmin_data_import_migration.constants.ts
/**
 * @file superadmin_data_import_migration.constants.ts
 * @description Constants for honest Reading Room Migration Ingestion, Validation Rules, and Batch Lifecycles.
 */

export const IMPORT_ENTITY_TYPES = {
  MEMBERS: 'MEMBERS',
  SEATS: 'SEATS',
  LOCKERS: 'LOCKERS',
  PAYMENTS: 'PAYMENTS',
} as const;

export const DUPLICATE_STRATEGIES = {
  SKIP: 'SKIP',
  OVERWRITE: 'OVERWRITE',
  ERROR: 'ERROR',
} as const;

export const BATCH_STATUS = {
  VALIDATING: 'VALIDATING',
  VALIDATED: 'VALIDATED',
  COMMITTING: 'COMMITTING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  ROLLED_BACK: 'ROLLED_BACK',
} as const;

export const SUPPORTED_IMPORT_EXTENSIONS = ['.csv', '.json'] as const;

export const VALIDATION_SEVERITY = {
  ERROR: 'ERROR',
  WARNING: 'WARNING',
  DUPLICATE: 'DUPLICATE',
} as const;

export const IMPORT_COLUMN_HINTS: Record<keyof typeof IMPORT_ENTITY_TYPES, string> = {
  MEMBERS: 'name, email, phone, join_date (YYYY-MM-DD), expiry_date (YYYY-MM-DD), member_code?, status?, fee_status?, total_paid_minor?, due_fee_minor?',
  SEATS: 'seat_code, zone_label?, status? (FREE|OCCUPIED|EXPIRING|MAINTENANCE|BROKEN), maintenance_note?',
  LOCKERS: 'locker_code, key_number?, seat_number?, status? (FREE|OCCUPIED|MAINTENANCE|EXPIRED|UNKNOWN)',
  PAYMENTS: 'receipt_number, member_email (or member_id / member_code), payment_date (YYYY-MM-DD), amount_minor (or amount), mode (CASH|UPI|CARD|BANK), status?, remark?',
};
