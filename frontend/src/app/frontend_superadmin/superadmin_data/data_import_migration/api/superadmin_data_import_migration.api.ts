// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api.ts
/**
 * @file superadmin_data_import_migration.api.ts
 * @description API client for Data Import, Pre-flight Dry-Run Validation, and Batch Management.
 */

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { IMPORT_MIGRATION_URLS } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/config/superadmin_data_import_migration.url_config';
import {
  ImportMigrationBranchOptionSchema,
  ImportMigrationLibraryOptionSchema,
  ImportOverviewResponseSchema,
  PreflightValidationResultSchema,
  RollbackResponseSchema,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/schemas/superadmin_data_import_migration.schemas';
import type {
  ImportOverview,
  ImportBatchRecord,
  PreflightValidationResult,
  PreflightValidatePayload,
  CommitImportPayload,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';
import {
  assertNotExplicitFailure,
  extractImportMigrationArray,
  normalizeImportBatchRecord,
  triggerImportCsvDownload,
  unwrapImportPayload,
} from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/SuperadminDataImportMigrationNormalizers';

export interface ImportMigrationLibraryOption {
  id: string;
  name: string;
  code: string;
}

export interface ImportMigrationBranchOption {
  id: string;
  libraryId: string;
  name: string;
  code: string;
}

export async function fetchImportOverview(): Promise<ImportOverview> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.OVERVIEW);
  const payload = unwrapImportPayload(res);
  if (!payload || typeof payload !== 'object') {
    throw new Error('Unexpected response from import overview endpoint');
  }
  const r = payload as Record<string, unknown>;
  const parsed = ImportOverviewResponseSchema.safeParse({
    totalBatchesRun: r.totalBatchesRun ?? r.totalBatches ?? 0,
    totalRecordsIngested: r.totalRecordsIngested ?? 0,
    lastMigrationAt: r.lastMigrationAt ?? null,
    activeRollbackSnapshotsCount: r.activeRollbackSnapshotsCount ?? r.committedBatches ?? 0,
  });
  if (!parsed.success) throw new Error('Invalid import overview response from server');
  return parsed.data;
}

export async function fetchImportBatches(filters?: { status?: string; tenantId?: string }): Promise<ImportBatchRecord[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== 'ALL') params.set('status', filters.status);
  if (filters?.tenantId && filters.tenantId !== 'ALL') params.set('tenantId', filters.tenantId);
  const qs = params.toString();
  const res = await apiFetch<unknown>(`${IMPORT_MIGRATION_URLS.BATCHES_LIST}${qs ? `?${qs}` : ''}`);
  assertNotExplicitFailure(res);
  const payload = unwrapImportPayload(res);
  const rawList =
    extractImportMigrationArray(res) ??
    (Array.isArray(payload)
      ? payload
      : payload && typeof payload === 'object' && Array.isArray((payload as { items?: unknown }).items)
        ? (payload as { items: unknown[] }).items
        : null);
  if (!rawList) throw new Error('Unexpected response from import batches endpoint');
  const results: ImportBatchRecord[] = [];
  for (const item of rawList) {
    const normalized = normalizeImportBatchRecord(item);
    if (!normalized) throw new Error('Malformed import batch record received from server');
    results.push(normalized);
  }
  return results;
}

export async function runPreflightValidation(
  payload: PreflightValidatePayload,
  idempotencyKey?: string,
): Promise<PreflightValidationResult> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.VALIDATE_PREFLIGHT, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = unwrapImportPayload(res) as Record<string, unknown>;
  const parsed = PreflightValidationResultSchema.safeParse({
    preflightId: String(data.preflightId ?? data.id ?? ''),
    fileName: String(data.fileName ?? data.originalFileName ?? payload.fileName),
    fileSizeBytes: Number(data.fileSizeBytes ?? payload.fileSizeBytes),
    entityType: String(data.entityType ?? payload.entityType),
    totalRows: Number(data.totalRows ?? data.totalRecords ?? data.rowCount ?? 0),
    validRows: Number(data.validRows ?? data.importedRecords ?? 0),
    invalidRows: Number(data.invalidRows ?? data.failedRecords ?? 0),
    duplicateRows: Number(data.duplicateRows ?? data.duplicateRecords ?? 0),
    issues: Array.isArray(data.issues) ? data.issues : [],
    canProceed: typeof data.canProceed === 'boolean' ? data.canProceed : true,
  });
  if (!parsed.success) throw new Error('Invalid pre-flight validation response from server');
  return parsed.data;
}

export async function commitImportBatch(payload: CommitImportPayload, idempotencyKey?: string): Promise<ImportBatchRecord> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.COMMIT_IMPORT, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const normalized = normalizeImportBatchRecord(unwrapImportPayload(res));
  if (!normalized) throw new Error('Invalid commit batch response from server');
  return normalized;
}

export async function rollbackImportBatch(batchId: string, idempotencyKey?: string): Promise<{ success: boolean; batchId: string }> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.ROLLBACK_IMPORT(batchId), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  const data = unwrapImportPayload(res) as Record<string, unknown>;
  const parsed = RollbackResponseSchema.safeParse({
    success: data?.success ?? true,
    batchId: String(data?.batchId ?? data?.id ?? batchId),
  });
  if (!parsed.success) throw new Error('Invalid rollback response from server');
  return parsed.data;
}

export async function downloadBatchErrorsCsv(batchId: string, batchNumber?: string): Promise<void> {
  const data = unwrapImportPayload(await apiFetch<unknown>(IMPORT_MIGRATION_URLS.DOWNLOAD_ERROR_CSV(batchId)));
  const csv = typeof data === 'string' ? data : String((data as Record<string, unknown>)?.csv ?? '');
  if (!csv.trim()) throw new Error('No validation error CSV data returned for this batch.');
  triggerImportCsvDownload(csv, `${batchNumber || batchId}-errors.csv`);
}

export async function downloadAllImportErrorsCsv(): Promise<void> {
  const data = unwrapImportPayload(await apiFetch<unknown>(IMPORT_MIGRATION_URLS.ALL_ERRORS_CSV));
  const csv = typeof data === 'string' ? data : String((data as Record<string, unknown>)?.csv ?? '');
  if (!csv.trim()) throw new Error('No validation error CSV data available.');
  triggerImportCsvDownload(csv, 'all-import-validation-errors.csv');
}

export async function fetchImportMigrationLibraries(): Promise<ImportMigrationLibraryOption[]> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.LIBRARIES_LIST);
  assertNotExplicitFailure(res);
  const items = extractImportMigrationArray(res);
  if (!items) throw new Error('Unexpected response from import libraries endpoint');
  const results: ImportMigrationLibraryOption[] = [];
  for (const item of items) {
    const rec = (item ?? {}) as Record<string, unknown>;
    const parsed = ImportMigrationLibraryOptionSchema.safeParse({
      id: String(rec.id ?? '').trim(),
      name: String(rec.name ?? 'Library'),
      code: String(rec.code ?? ''),
    });
    if (!parsed.success) throw new Error('Malformed library option received from server');
    results.push(parsed.data);
  }
  return results;
}

export async function fetchImportMigrationBranches(): Promise<ImportMigrationBranchOption[]> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.BRANCHES_LIST);
  assertNotExplicitFailure(res);
  const items = extractImportMigrationArray(res);
  if (!items) throw new Error('Unexpected response from import branches endpoint');
  return items.map((item) => {
    const rec = (item ?? {}) as Record<string, unknown>;
    const parsed = ImportMigrationBranchOptionSchema.safeParse({
      id: String(rec.id ?? '').trim(),
      libraryId: String(rec.libraryId ?? rec.library_id ?? '').trim(),
      name: String(rec.name ?? 'Branch'),
      code: String(rec.code ?? ''),
    });
    if (!parsed.success) throw new Error('Malformed branch option received from server');
    return parsed.data;
  });
}
