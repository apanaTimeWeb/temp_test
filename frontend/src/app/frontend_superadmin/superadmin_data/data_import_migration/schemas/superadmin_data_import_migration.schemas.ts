// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/schemas/superadmin_data_import_migration.schemas.ts
/**
 * @file superadmin_data_import_migration.schemas.ts
 * @description Zod validation schemas for Migration Pre-flight Validation, Commit, and API responses.
 */

import { z } from 'zod';
import { SUPPORTED_IMPORT_EXTENSIONS } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/constants/superadmin_data_import_migration.constants';

export const ImportEntityTypeSchema = z.enum([
  'SEATS_LOCKERS_INVENTORY',
  'PATRONS',
  'CIRCULATION_HISTORY',
  'FINES_FEES',
]);

export const DuplicateStrategySchema = z.enum(['SKIP', 'OVERWRITE', 'ERROR']);

export const BatchStatusSchema = z.enum([
  'VALIDATING',
  'VALIDATED',
  'COMMITTING',
  'COMPLETED',
  'FAILED',
  'ROLLED_BACK',
]);

export const PreflightValidateSchema = z.object({
  tenantId: z.string().min(1, 'Target library tenant must be selected'),
  entityType: ImportEntityTypeSchema,
  duplicateStrategy: DuplicateStrategySchema,
  fileName: z
    .string()
    .min(1, 'A migration file must be uploaded')
    .refine(
      (name) => {
        const lower = name.toLowerCase();
        return SUPPORTED_IMPORT_EXTENSIONS.some((ext) => lower.endsWith(ext));
      },
      { message: 'Supported formats: .csv, .xlsx, .json, .mrc' },
    ),
  fileSizeBytes: z.number().positive('File size must be greater than zero'),
  rowCount: z.number().int().positive().optional(),
  rows: z.array(z.record(z.string(), z.unknown())).optional(),
});

export const CommitImportSchema = z.object({
  preflightId: z.string().min(1, 'Preflight ID is required'),
  tenantId: z.string().min(1, 'Tenant ID is required'),
  entityType: ImportEntityTypeSchema,
  duplicateStrategy: DuplicateStrategySchema,
  takeRollbackSnapshot: z.boolean().default(true),
});

export const ValidationIssueSchema = z.object({
  rowNumber: z.coerce.number().int().nonnegative(),
  field: z.string(),
  message: z.string(),
  severity: z.enum(['ERROR', 'WARNING', 'DUPLICATE']).default('ERROR'),
  duplicateIdentifier: z.string().nullable().optional(),
});

export const PreflightValidationResultSchema = z.object({
  preflightId: z.string().min(1),
  fileName: z.string().min(1),
  fileSizeBytes: z.coerce.number().nonnegative(),
  entityType: ImportEntityTypeSchema,
  totalRows: z.coerce.number().int().nonnegative(),
  validRows: z.coerce.number().int().nonnegative(),
  invalidRows: z.coerce.number().int().nonnegative(),
  duplicateRows: z.coerce.number().int().nonnegative(),
  issues: z.array(ValidationIssueSchema).default([]),
  canProceed: z.boolean(),
});

export const ImportBatchRecordSchema = z.object({
  id: z.string().min(1),
  batchNumber: z.string().min(1),
  tenantId: z.string().min(1),
  tenantName: z.string().min(1),
  entityType: z.string().min(1),
  originalFileName: z.string().min(1),
  totalRecords: z.coerce.number().int().nonnegative(),
  importedRecords: z.coerce.number().int().nonnegative(),
  failedRecords: z.coerce.number().int().nonnegative(),
  duplicateRecords: z.coerce.number().int().nonnegative(),
  status: BatchStatusSchema,
  rollbackSnapshotId: z.string().nullable(),
  errorCsvUrl: z.string().nullable(),
  createdAt: z.string().min(1),
  completedAt: z.string().nullable(),
  operatorId: z.string().min(1),
});

export const ImportOverviewResponseSchema = z.object({
  totalBatchesRun: z.coerce.number().int().nonnegative(),
  totalRecordsIngested: z.coerce.number().int().nonnegative(),
  lastMigrationAt: z.string().nullable(),
  activeRollbackSnapshotsCount: z.coerce.number().int().nonnegative(),
});

export const ImportMigrationLibraryOptionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  code: z.string().default(''),
});

export const RollbackResponseSchema = z.object({
  success: z.boolean().default(true),
  batchId: z.string().min(1),
});

export type PreflightValidateFormData = z.infer<typeof PreflightValidateSchema>;
export type CommitImportFormData = z.infer<typeof CommitImportSchema>;
