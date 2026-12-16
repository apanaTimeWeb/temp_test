// schemas/superadmin_data_overview.schemas.ts
// Zod runtime validation schemas for Superadmin Data Overview

import { z } from 'zod';

export const SuperadminDataOverviewMetricsSchema = z.object({
  platformDrScore: z.coerce.number().min(0).max(100),
  activeSchedulesCount: z.coerce.number().nonnegative(),
  totalSnapshotsCount: z.coerce.number().nonnegative(),
  totalStorageUsedGb: z.coerce.number().nonnegative(),
  storageQuotaGb: z.coerce.number().positive(),
  lastBackupTimestamp: z.string().nullable(),
  lastRestoreDrillTimestamp: z.string().nullable(),
  replicationHealth: z.enum(['OPTIMAL', 'DEGRADED', 'FAILED']),
  tenantIsolationIntegrity: z.enum(['VERIFIED_100_PERCENT', 'ATTENTION_REQUIRED']),
});

export const SuperadminDataOverviewRpoRtoSchema = z.object({
  targetRpoMinutes: z.coerce.number().positive(),
  currentRpoMinutes: z.coerce.number().nonnegative(),
  rpoStatus: z.enum(['COMPLIANT', 'BREACHED']),
  targetRtoMinutes: z.coerce.number().positive(),
  testedRtoMinutes: z.coerce.number().nonnegative(),
  rtoStatus: z.enum(['COMPLIANT', 'BREACHED']),
  lastDrillPassRate: z.coerce.number().min(0).max(100),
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
});

export const SuperadminDataOverviewStorageCategorySchema = z.object({
  category: z.string().min(1),
  sizeGb: z.coerce.number().nonnegative(),
  percentage: z.coerce.number().min(0).max(100),
  variant: z.enum(['primary', 'info', 'success', 'warning']).optional(),
  colorHex: z.string().optional(),
});

export const SuperadminDataQuickBackupPayloadSchema = z.object({
  snapshotName: z.string().trim().min(3, 'Snapshot identifier must be at least 3 characters').max(64),
  backupType: z.enum(['FULL_PLATFORM', 'TENANT_DATABASE_ONLY', 'BLOB_STORAGE_ONLY']),
  encryptionMode: z.literal('AES_256_GCM'),
  dualRegionSync: z.boolean(),
  reason: z.string().trim().min(5, 'Audit reason must be at least 5 characters').max(255),
});

export const SuperadminQuickBackupResponseSchema = z.object({
  snapshotId: z.string().min(1),
  status: z.string().min(1),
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
