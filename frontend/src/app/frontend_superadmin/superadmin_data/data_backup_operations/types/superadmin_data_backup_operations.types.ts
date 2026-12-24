// types/superadmin_data_backup_operations.types.ts
// Canonical TypeScript interfaces for Superadmin Data Backup Operations

export interface SuperadminBackupLibraryOption {
  id: string;
  name: string;
  code: string;
}

export interface SuperadminBackupSchedule {
  id: string;
  name: string;
  frequency: 'HOURLY_WAL' | 'DAILY' | 'TWICE_DAILY' | 'WEEKLY';
  cronExpression: string;
  scope: 'FULL_PLATFORM' | 'TENANT_DATABASES' | 'TENANT_SNAPSHOT' | 'BINARY_BLOBS';
  libraryId?: string;
  storageTarget: 'LOCAL_DISK' | 'DUAL_REGION' | 'PRIMARY_ONLY' | 'GLACIER_ARCHIVE';
  retentionDays: number;
  encryptionStandard: 'NONE' | 'AES_256_GCM' | 'CHACHA20';
  isActive: boolean;
  lastRunTimestamp?: string;
  lastRunStatus?: 'SUCCESS' | 'VERIFIED' | 'FAILED' | 'IN_PROGRESS';
  nextRunTimestamp: string;
}

export interface SuperadminFullPlatformBackupRequest {
  snapshotLabel: string;
  scope: 'FULL_PLATFORM' | 'TENANT_DATABASES' | 'TENANT_SNAPSHOT' | 'BINARY_BLOBS';
  libraryId?: string;
  dualCloudSync: boolean;
  includeAuditLogs: boolean;
  reason: string;
}
