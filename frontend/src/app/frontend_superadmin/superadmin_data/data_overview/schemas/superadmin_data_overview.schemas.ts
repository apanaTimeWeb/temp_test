// schemas/superadmin_data_overview.schemas.ts
// Zod runtime validation schemas for Superadmin Data Overview

import { z } from 'zod';

export const SuperadminDataOverviewMetricsSchema = z.object({
  platformDrScore: z.coerce.number().min(0).max(100),
  activeSchedulesCount: z.coerce.number().nonnegative(),
  totalSnapshotsCount: z.coerce.number().nonnegative(),
  queuedSnapshotsCount: z.coerce.number().nonnegative().optional(),
  totalStorageUsedGb: z.coerce.number().nonnegative(),
  totalStorageUsedMb: z.coerce.number().nonnegative().optional(),
  storageQuotaGb: z.coerce.number().positive().nullable().default(null),
  lastBackupTimestamp: z.string().nullable(),
  lastRestoreDrillTimestamp: z.string().nullable(),
  replicationHealth: z.enum(['OPTIMAL', 'SINGLE_NODE', 'DEGRADED', 'FAILED']),
  tenantIsolationIntegrity: z.enum(['VERIFIED', 'NOT_VERIFIED', 'ATTENTION_REQUIRED', 'VERIFIED_100_PERCENT']),
  replicaCount: z.coerce.number().nonnegative().optional(),
  databaseVersion: z.string().optional(),
  backupEngineAvailable: z.boolean().optional(),
  encryptionActive: z.boolean().optional(),
});

export const SuperadminDataOverviewRpoRtoSchema = z.object({
  targetRpoMinutes: z.coerce.number().positive(),
  currentRpoMinutes: z.coerce.number().nonnegative().nullable(),
  rpoStatus: z.enum(['COMPLIANT', 'BREACHED', 'NO_BACKUP']),
  targetRtoMinutes: z.coerce.number().positive(),
  testedRtoMinutes: z.coerce.number().nonnegative().nullable(),
  rtoStatus: z.enum(['COMPLIANT', 'BREACHED', 'NOT_TESTED']),
  lastDrillPassRate: z.coerce.number().min(0).max(100).nullable(),
  totalDrills: z.coerce.number().nonnegative().optional(),
  completedBackupsCount: z.coerce.number().nonnegative().optional(),
  nextScheduledDrill: z.string().nullable(),
});

export const SuperadminDataOverviewActivityItemSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string().min(1),
  type: z.enum(['BACKUP', 'RESTORE', 'EXPORT', 'IMPORT', 'ARCHIVE']),
  title: z.string().min(1),
  details: z.string().default(''),
  tenantName: z.string().optional(),
  status: z.enum(['SUCCESS', 'IN_PROGRESS', 'FAILED']),
  durationSeconds: z.coerce.number().nonnegative().default(0),
  canDownload: z.boolean().optional(),
  backupId: z.string().optional(),
});

export const SuperadminDataOverviewStorageCategorySchema = z.object({
  category: z.string().min(1),
  sizeGb: z.coerce.number().nonnegative(),
  sizeMb: z.coerce.number().nonnegative().optional(),
  percentage: z.coerce.number().min(0).max(100),
  variant: z.enum(['primary', 'info', 'success', 'warning']).optional(),
  colorHex: z.string().optional(),
});

export const SuperadminDataQuickBackupPayloadSchema = z.object({
  snapshotName: z.string().trim().min(3, 'Snapshot identifier must be at least 3 characters').max(64),
  backupType: z.enum(['FULL_PLATFORM', 'TENANT_DATABASE_ONLY', 'BLOB_STORAGE_ONLY']),
  encryptionMode: z.enum(['AES_256_GCM', 'NONE']),
  dualRegionSync: z.boolean(),
  reason: z.string().trim().min(5, 'Audit reason must be at least 5 characters').max(255),
});

export const SuperadminQuickBackupResponseSchema = z.object({
  snapshotId: z.string().min(1),
  status: z.string().min(1),
  sizeBytes: z.coerce.number().nonnegative().optional(),
  sha256Checksum: z.string().optional(),
});

export const SuperadminRestoreDrillResponseSchema = z.object({
  drillId: z.string().min(1),
  snapshotId: z.string().min(1),
  status: z.string().min(1),
  checksumVerified: z.boolean(),
  durationMs: z.coerce.number().nonnegative(),
  tablesVerified: z.coerce.number().nonnegative(),
});

export type SuperadminDataQuickBackupPayload = z.infer<typeof SuperadminDataQuickBackupPayloadSchema>;
export type SuperadminQuickBackupResponse = z.infer<typeof SuperadminQuickBackupResponseSchema>;
export type SuperadminRestoreDrillResponse = z.infer<typeof SuperadminRestoreDrillResponseSchema>;
