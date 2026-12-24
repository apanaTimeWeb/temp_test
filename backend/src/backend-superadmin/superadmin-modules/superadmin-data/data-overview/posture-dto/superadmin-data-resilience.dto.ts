// RESPONSIBILITY: Strict Zod request/query DTO schemas for data-overview (data-resilience-posture).
// FLOW: controllers/services -> superadmin-data-resilience.dto.ts

import { z } from 'zod';

export const QuickBackupRequestSchema = z
  .object({
    snapshotName: z.string().trim().min(3).max(100).optional(),
    backupType: z.enum(['FULL_PLATFORM', 'TENANT_DATABASE_ONLY', 'BLOB_STORAGE_ONLY']).optional().default('FULL_PLATFORM'),
    encryptionMode: z.enum(['AES_256_GCM', 'NONE']).optional().default('NONE'),
    dualRegionSync: z.boolean().optional().default(false),
    reason: z.string().trim().min(5).max(500).optional(),
  })
  .strict();

export const DataResilienceFormatSchema = z.enum(['json', 'rag']);

export interface SuperadminDataResilienceActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}
