// RESPONSIBILITY: Strict Zod request/filter DTO schemas for Reading Room data import-migration.
// FLOW: controllers/services -> superadmin-import-migration.dto.ts

import { z } from 'zod';

export const IMPORT_ENTITY_TYPE_ENUM = z.enum([
  'MEMBERS',
  'SEATS',
  'LOCKERS',
  'PAYMENTS',
]);

export const DUPLICATE_STRATEGY_ENUM = z.enum(['SKIP', 'OVERWRITE', 'ERROR']);

export const BATCH_STATUS_FILTER_ENUM = z.enum([
  'VALIDATING',
  'VALIDATED',
  'COMMITTING',
  'COMPLETED',
  'COMMITTED',
  'FAILED',
  'ROLLED_BACK',
]);

export const BatchUuidSchema = z.string().uuid();

export const ImportBatchSchema = z
  .object({
    libraryId: z.string().uuid().optional(),
    tenantId: z.string().uuid().optional(),
    branchId: z.string().uuid(),
    entityType: IMPORT_ENTITY_TYPE_ENUM,
    duplicateStrategy: DUPLICATE_STRATEGY_ENUM.optional().default('SKIP'),
    fileName: z.string().trim().min(1).max(512),
    fileSizeBytes: z.coerce.number().int().min(1).max(524288000),
    rowCount: z.coerce.number().int().min(1).max(100000).optional(),
    rows: z.array(z.record(z.string(), z.unknown())).min(1).max(5000),
  })
  .strict()
  .refine((val) => Boolean(val.libraryId || val.tenantId), {
    message: 'libraryId or tenantId is required',
  })
  .refine((val) => !(val.libraryId && val.tenantId && val.libraryId !== val.tenantId), {
    message: 'libraryId and tenantId must match when both are provided',
  })
  .refine((val) => /\.(csv|json)$/i.test(val.fileName), {
    message: 'Only .csv and .json import files are supported',
  });

export const ImportBatchCommitSchema = z
  .object({
    batchId: z.string().uuid().optional(),
    preflightId: z.string().uuid().optional(),
    tenantId: z.string().uuid().optional(),
    libraryId: z.string().uuid().optional(),
    branchId: z.string().uuid().optional(),
    entityType: IMPORT_ENTITY_TYPE_ENUM.optional(),
    duplicateStrategy: DUPLICATE_STRATEGY_ENUM.optional(),
    takeRollbackSnapshot: z.boolean().optional().default(true),
  })
  .strict()
  .refine((val) => Boolean(val.batchId || val.preflightId), {
    message: 'batchId or preflightId is required',
  })
  .refine((val) => !(val.libraryId && val.tenantId && val.libraryId !== val.tenantId), {
    message: 'libraryId and tenantId must match when both are provided',
  });

export const ImportBatchFilterSchema = z
  .object({
    libraryId: z.string().uuid().optional(),
    entityType: IMPORT_ENTITY_TYPE_ENUM.optional(),
    status: BATCH_STATUS_FILTER_ENUM.optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const ImportFormatSchema = z.enum(['json', 'rag']);

export interface SuperadminImportActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}
