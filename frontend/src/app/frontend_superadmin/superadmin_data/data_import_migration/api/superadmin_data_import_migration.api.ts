// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api.ts
/**
 * @file superadmin_data_import_migration.api.ts
 * @description API client for Data Import, Pre-flight Dry-Run Validation, and Batch Management.
 */

import { apiFetch } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { IMPORT_MIGRATION_URLS } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/config/superadmin_data_import_migration.url_config';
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

export async function fetchImportOverview(): Promise<ImportOverview> {
  const res = await apiFetch<unknown>(IMPORT_MIGRATION_URLS.OVERVIEW);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      totalBatchesRun: items.length,
      totalRecordsIngested: 0,
      lastMigrationAt: null,
      activeRollbackSnapshotsCount: 0,
    };
  }
  const payload = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res;
  if (!payload || typeof payload !== 'object') {
    throw new Error('Unexpected response from import overview endpoint');
  }
  return payload as ImportOverview;
}

export async function fetchImportBatches(filters?: {
  status?: string;
  tenantId?: string;
}): Promise<ImportBatchRecord[]> {
  const searchParams = new URLSearchParams();
  if (filters?.status) searchParams.set('status', filters.status);
  if (filters?.tenantId) searchParams.set('tenantId', filters.tenantId);
  const qs = searchParams.toString();
  const endpoint = `${IMPORT_MIGRATION_URLS.BATCHES_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  if (items) return items as ImportBatchRecord[];
  const payload = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res;
  return Array.isArray(payload) ? (payload as ImportBatchRecord[]) : [];
}

export async function runPreflightValidation(
  payload: PreflightValidatePayload
): Promise<PreflightValidationResult> {
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-pfl-' + Date.now();

  const res = await apiFetch<PreflightValidationResult>(IMPORT_MIGRATION_URLS.VALIDATE_PREFLIGHT, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.success) throw new Error(res.message);
  return res.data;
}

export async function commitImportBatch(
  payload: CommitImportPayload
): Promise<ImportBatchRecord> {
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-cmt-' + Date.now();

  const res = await apiFetch<ImportBatchRecord>(IMPORT_MIGRATION_URLS.COMMIT_IMPORT, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!res.success) throw new Error(res.message);
  return res.data;
}

export async function rollbackImportBatch(
  batchId: string
): Promise<{ success: boolean; batchId: string }> {
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-rb-' + Date.now();

  const res = await apiFetch<{ success: boolean; batchId: string }>(IMPORT_MIGRATION_URLS.ROLLBACK_IMPORT(batchId), {
    method: 'POST',
    idempotencyKey,
  });
  if (!res.success) throw new Error(res.message);
  return res.data;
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
      const id = String(rec.id ?? '').trim();
      if (!id) return null;
      return {
        id,
        name: String(rec.name ?? 'Library'),
        code: String(rec.code ?? ''),
      };
    })
    .filter((t): t is ImportMigrationLibraryOption => t !== null);
}
