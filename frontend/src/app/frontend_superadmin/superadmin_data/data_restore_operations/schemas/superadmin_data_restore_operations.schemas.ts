// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/schemas/superadmin_data_restore_operations.schemas.ts
/**
 * @file superadmin_data_restore_operations.schemas.ts
 * @description Zod validation schemas for Restore Operations, requiring explicit confirmation text, plus API response schemas.
 */

import { z } from 'zod';
import { RESTORE_TYPE_CONFIRM_KEY } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/constants/superadmin_data_restore_operations.constants';

export const RestoreExecutionSchema = z.object({
  snapshotId: z.string().min(1, 'Snapshot ID is required'),
  targetType: z.enum(['FULL_PLATFORM', 'SPECIFIC_TENANT', 'SANDBOX_DRILL']),
  targetTenantId: z.string().optional().nullable(),
  reason: z.string().min(10, 'Reason must be at least 10 characters explaining disaster recovery necessity'),
  pointInTimeIso: z.string().optional().nullable(),
  confirmationText: z.literal(RESTORE_TYPE_CONFIRM_KEY, {
    errorMap: () => ({ message: `Must type "${RESTORE_TYPE_CONFIRM_KEY}" to authorize restore operation` }),
  }),
});

export const TriggerDrillSchema = z.object({
  snapshotId: z.string().min(1, 'Snapshot ID is required'),
  notes: z.string().default('Automated Weekly Disaster Recovery Sandbox Drill'),
});

export const RestoreOperationsOverviewSchema = z.object({
  totalSnapshots: z.coerce.number().int().nonnegative(),
  verifiedSnapshots: z.coerce.number().int().nonnegative(),
  lastDrillResult: z.object({
    status: z.enum(['PASSED', 'RUNNING', 'FAILED', 'SCHEDULED', 'NOT_TESTED']),
    simulatedRtoMinutes: z.coerce.number().nonnegative().nullable(),
    executedAt: z.string(),
  }),
  tenantIsolationGuarantee: z.boolean(),
});

export const BackupSnapshotRecordSchema = z.object({
  id: z.string().min(1),
  snapshotNumber: z.string().min(1),
  scope: z.enum(['FULL', 'INCREMENTAL', 'TENANT_ISOLATED']),
  tenantId: z.string().nullable(),
  tenantName: z.string().nullable(),
  createdAt: z.string().min(1),
  sizeBytes: z.coerce.number().nonnegative(),
  sha256Checksum: z.string().default(''),
  encryptionAlgorithm: z.enum(['NONE', 'AES-GCM-256', 'CHACHA20-POLY1305']),
  storageLocation: z.string(),
  verificationStatus: z.enum(['VERIFIED', 'TESTING', 'FAILED', 'UNTESTED']),
  lastDrillAt: z.string().nullable(),
  retentionExpiresAt: z.string(),
  metadata: z.object({
    totalRecords: z.coerce.number().nonnegative(),
    databaseVersion: z.string(),
    schemaMigrationVersion: z.string(),
  }),
});

export const RestoreDrillRecordSchema = z.object({
  id: z.string().min(1),
  snapshotId: z.string().min(1),
  snapshotNumber: z.string().min(1),
  executedAt: z.string().min(1),
  durationSeconds: z.coerce.number().nonnegative(),
  status: z.enum(['PASSED', 'RUNNING', 'FAILED', 'SCHEDULED', 'NOT_TESTED']),
  simulatedRtoMinutes: z.coerce.number().nonnegative().nullable(),
  checksumMatch: z.boolean(),
  tenantIsolationPass: z.boolean(),
  notes: z.string(),
  operatorId: z.string(),
});

export const RestoreExecutionResponseSchema = z.object({
  restoreJobId: z.string().min(1),
  snapshotId: z.string().min(1),
  status: z.enum(['PENDING_VERIFICATION', 'VERIFIED_READY', 'QUEUED', 'IN_PROGRESS', 'COMPLETED', 'FAILED', 'ROLLED_BACK']),
  startedAt: z.string(),
  estimatedCompletionAt: z.string(),
  sandboxIsolationVerified: z.boolean(),
  auditLogId: z.string(),
});

export const VerifyChecksumResponseSchema = z.object({
  snapshotId: z.string().min(1),
  verified: z.boolean(),
  status: z.string().min(1),
  actorId: z.string().optional(),
});

export type RestoreExecutionFormData = z.infer<typeof RestoreExecutionSchema>;
export type TriggerDrillFormData = z.infer<typeof TriggerDrillSchema>;
export type VerifyChecksumResponse = z.infer<typeof VerifyChecksumResponseSchema>;
