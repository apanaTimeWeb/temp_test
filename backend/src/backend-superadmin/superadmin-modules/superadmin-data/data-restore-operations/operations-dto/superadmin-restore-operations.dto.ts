// RESPONSIBILITY: Strict Zod request/query DTO schemas for data-restore-operations.
// FLOW: controllers/services -> superadmin-restore-operations.dto.ts

import { z } from 'zod';

export const RestoreRequestSchema = z
  .object({
    snapshotId: z.string().uuid(),
    targetLibraryId: z.string().uuid().optional().nullable(),
    targetTenantId: z.string().uuid().optional().nullable(),
    targetType: z.enum(['FULL_PLATFORM', 'SPECIFIC_TENANT', 'SANDBOX_DRILL']).optional(),
    confirmationText: z.literal('CONFIRM-RESTORE').optional(),
    pointInTimeIso: z.string().optional().nullable(),
    reason: z.string().trim().min(5).max(1000),
  })
  .strict()
  .refine(
    (val) => !(val.targetLibraryId && val.targetTenantId && val.targetLibraryId !== val.targetTenantId),
    { message: 'targetLibraryId and targetTenantId must match when both are provided' },
  );

export const SandboxDrillRequestSchema = z
  .object({
    snapshotId: z.string().uuid(),
    notes: z.string().trim().min(1).max(1000).optional(),
    reason: z.string().trim().min(5).max(1000).optional(),
    targetLibraryId: z.string().uuid().optional().nullable(),
  })
  .strict();

export const SnapshotIdSchema = z.string().uuid();
export const RestoreFormatSchema = z.enum(['json', 'rag']);

export interface SuperadminRestoreActor {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}
