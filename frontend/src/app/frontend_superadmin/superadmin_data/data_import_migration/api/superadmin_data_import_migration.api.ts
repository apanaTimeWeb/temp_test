// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api.ts
/**
 * @file superadmin_data_import_migration.api.ts
 * @description API client for Data Import, Pre-flight Dry-Run Validation, and Batch Management.
 */

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { IMPORT_MIGRATION_URLS } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/config/superadmin_data_import_migration.url_config';
import {
  ImportBatchRecordSchema,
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

function assertNotExplicitFailure(res: unknown): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    throw new Error(String((res as { message?: unknown }).message || 'Request failed'));
  }
}

function unwrapPayload(res: unknown): unknown {
  assertNotExplicitFailure(res);
  if (res && typeof res === 'object' && 'data' in res) {
    const data = (res as { data?: unknown }).data;
    if (data !== undefined && data !== null) return data;
  }
  return res;
}

function normalizeBatchStatus(status: unknown): ImportBatchRecord['status'] {
  const s = String(status ?? 'VALIDATED').toUpperCase();
  if (s === 'COMMITTED') return 'COMPLETED';
  if (s === 'VALIDATING' || s === 'VALIDATED' || s === 'COMMITTING' || s === 'COMPLETED' || s === 'FAILED' || s === 'ROLLED_BACK') {
    return s;
  }
  return 'VALIDATED';
}

function normalizeBatchRecord(raw: unknown): ImportBatchRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = String(r.id ?? '').trim();
  if (!id) return null;

  const tenantId = String(r.tenantId ?? r.libraryId ?? r.library_id ?? '').trim() || 'unknown';
  const totalRecords = Number(r.totalRecords ?? r.rowCount ?? 0);
  const status = normalizeBatchStatus(r.status);
  const candidate = {
    id,
    batchNumber: String(r.batchNumber ?? r.batch_number ?? `MIG-${id.slice(0, 8).toUpperCase()}`),
    tenantId,
    tenantName: String(r.tenantName ?? r.tenant_name ?? tenantId),
    entityType: String(r.entityType ?? r.entity_type ?? 'PATRONS'),
    originalFileName: String(r.originalFileName ?? r.original_file_name ?? r.fileName ?? 'import.csv'),
    totalRecords,
    importedRecords: Number(r.importedRecords ?? r.imported_records ?? (status === 'COMPLETED' ? totalRecords : 0)),
    failedRecords: Number(r.failedRecords ?? r.failed_records ?? 0),
    duplicateRecords: Number(r.duplicateRecords ?? r.duplicate_records ?? 0),
    status,
    rollbackSnapshotId: r.rollbackSnapshotId ? String(r.rollbackSnapshotId) : r.rollback_snapshot_id ? String(r.rollback_snapshot_id) : null,
    errorCsvUrl: r.errorCsvUrl ? String(r.errorCsvUrl) : null,
    createdAt: String(r.createdAt ?? r.created_at ?? new Date().toISOString()),
    completedAt: r.completedAt ? String(r.completedAt) : r.completed_at ? String(r.completed_at) : null,
    operatorId: String(r.operatorId ?? r.requestedBy ?? r.requested_by ?? 'superadmin'),
  };

  const parsed = ImportBatchRecordSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

export async function fetchImportOverview(): Promise<ImportOverview> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.OVERVIEW);
  const payload = unwrapPayload(res);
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
  if (!parsed.success) {
    throw new Error('Invalid import overview response from server');
  }
  return parsed.data;
}

export async function fetchImportBatches(filters?: {
  status?: string;
  tenantId?: string;
}): Promise<ImportBatchRecord[]> {
  const searchParams = new URLSearchParams();
  if (filters?.status && filters.status !== 'ALL') searchParams.set('status', filters.status);
  if (filters?.tenantId && filters.tenantId !== 'ALL') searchParams.set('tenantId', filters.tenantId);
  const qs = searchParams.toString();
  const endpoint = `${IMPORT_MIGRATION_URLS.BATCHES_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  const rawList = items ?? (() => {
    const payload = unwrapPayload(res);
    if (Array.isArray(payload)) return payload;
    if (payload && typeof payload === 'object' && Array.isArray((payload as { items?: unknown }).items)) {
      return (payload as { items: unknown[] }).items;
    }
    return [];
  })();

  return rawList
    .map((item) => normalizeBatchRecord(item))
    .filter((b): b is ImportBatchRecord => b !== null);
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
  const data = unwrapPayload(res) as Record<string, unknown>;
  const normalized = {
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
  };
  const parsed = PreflightValidationResultSchema.safeParse(normalized);
  if (!parsed.success) {
    throw new Error('Invalid pre-flight validation response from server');
  }
  return parsed.data;
}

export async function commitImportBatch(
  payload: CommitImportPayload,
  idempotencyKey?: string,
): Promise<ImportBatchRecord> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.COMMIT_IMPORT, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = unwrapPayload(res);
  const normalized = normalizeBatchRecord(data);
  if (!normalized) {
    throw new Error('Invalid commit batch response from server');
  }
  return normalized;
}

export async function rollbackImportBatch(
  batchId: string,
  idempotencyKey?: string,
): Promise<{ success: boolean; batchId: string }> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.ROLLBACK_IMPORT(batchId), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  const data = unwrapPayload(res) as Record<string, unknown>;
  const parsed = RollbackResponseSchema.safeParse({
    success: data?.success ?? true,
    batchId: String(data?.batchId ?? data?.id ?? batchId),
  });
  if (!parsed.success) {
    throw new Error('Invalid rollback response from server');
  }
  return parsed.data;
}

function triggerCsvDownload(csvText: string, fileName: string): void {
  const blob = new Blob([`\uFEFF${csvText}`], { type: 'text/csv;charset=utf-8;' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

export async function downloadBatchErrorsCsv(batchId: string, batchNumber?: string): Promise<void> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.DOWNLOAD_ERROR_CSV(batchId));
  const data = unwrapPayload(res);
  const csv = typeof data === 'string'
    ? data
    : String((data as Record<string, unknown>)?.csv ?? '');
  if (!csv.trim()) {
    throw new Error('No validation error CSV data returned for this batch.');
  }
  triggerCsvDownload(csv, `${batchNumber || batchId}-errors.csv`);
}

export async function downloadAllImportErrorsCsv(): Promise<void> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.ALL_ERRORS_CSV);
  const data = unwrapPayload(res);
  const csv = typeof data === 'string'
    ? data
    : String((data as Record<string, unknown>)?.csv ?? '');
  if (!csv.trim()) {
    throw new Error('No validation error CSV data available.');
  }
  triggerCsvDownload(csv, 'all-import-validation-errors.csv');
}

export interface ImportMigrationLibraryOption {
  id: string;
  name: string;
  code: string;
}

export async function fetchImportMigrationLibraries(): Promise<ImportMigrationLibraryOption[]> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.LIBRARIES_LIST);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res) ?? [];
  return items
    .map((item) => {
      const rec = (item ?? {}) as Record<string, unknown>;
      const parsed = ImportMigrationLibraryOptionSchema.safeParse({
        id: String(rec.id ?? '').trim(),
        name: String(rec.name ?? 'Library'),
        code: String(rec.code ?? ''),
      });
      return parsed.success ? parsed.data : null;
    })
    .filter((t): t is ImportMigrationLibraryOption => t !== null);
}
