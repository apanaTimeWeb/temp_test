// RESPONSIBILITY: Constants for backup-operations: route prefixes, permissions, scopes, statuses, and error codes.
// FLOW: Controllers / Services / Repositories -> superadmin-backup-operations-constants

export const SUPERADMIN_BACKUP_OPERATIONS_ROUTE_PREFIXES = [
  'superadmin/backup/operations',
  'api/v1/superadmin/backup/operations',
  'superadmin/data/backup-operations',
  'api/v1/superadmin/data/backup-operations',
] as const;

export const SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS = {
  VIEW: 'superadmin.backup.view',
  TRIGGER: 'superadmin.backup.trigger',
} as const;

export const SUPERADMIN_BACKUP_SCOPES = [
  'PLATFORM_FULL',
  'TENANT_SNAPSHOT',
  'FULL_PLATFORM',
  'TENANT_DATABASES',
  'BINARY_BLOBS',
] as const;
export type SuperadminBackupScope = (typeof SUPERADMIN_BACKUP_SCOPES)[number];

export const SUPERADMIN_BACKUP_STATUSES = ['QUEUED', 'RUNNING', 'COMPLETED', 'FAILED'] as const;
export type SuperadminBackupStatus = (typeof SUPERADMIN_BACKUP_STATUSES)[number];

export const SUPERADMIN_BACKUP_FREQUENCIES = ['HOURLY_WAL', 'DAILY', 'TWICE_DAILY', 'WEEKLY'] as const;
export const SUPERADMIN_BACKUP_STORAGE_TARGETS = ['LOCAL_DISK', 'DUAL_REGION', 'PRIMARY_ONLY', 'GLACIER_ARCHIVE', 'AWS_S3_STANDARD'] as const;
export const SUPERADMIN_BACKUP_ENCRYPTION_STANDARDS = ['NONE', 'AES_256_GCM', 'CHACHA20'] as const;

export const SUPERADMIN_BACKUP_OPERATIONS_ERRORS = {
  FORBIDDEN: 'BACKUP.OPERATIONS.FORBIDDEN',
  VALIDATION: 'BACKUP.OPERATIONS.VALIDATION_FAILED',
  NOT_FOUND: 'BACKUP.OPERATIONS.NOT_FOUND',
  CONFLICT: 'BACKUP.OPERATIONS.CONFLICT',
  INTERNAL: 'BACKUP.OPERATIONS.INTERNAL_ERROR',
} as const;
