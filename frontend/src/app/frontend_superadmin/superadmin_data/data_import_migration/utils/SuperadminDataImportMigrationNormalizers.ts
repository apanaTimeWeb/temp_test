// RESPONSIBILITY: Leaf-local envelope unwrappers, batch normalizers, and CSV download helper for data_import_migration.
// FLOW: superadmin_data_import_migration.api.ts -> SuperadminDataImportMigrationNormalizers -> typed records

import { ImportBatchRecordSchema } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/schemas/superadmin_data_import_migration.schemas';
import type { ImportBatchRecord } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/types/superadmin_data_import_migration.types';
import { ImportMigrationRequestError } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/utils/SuperadminDataImportMigrationError';

export function safeApiError(res: unknown, fallback = 'Request failed'): string {
  const code =
    res && typeof res === 'object' && 'code' in res
      ? String((res as { code?: unknown }).code ?? '').toUpperCase()
      : '';
  if (code === 'UNAUTHORIZED' || code === 'UNAUTHENTICATED') return 'Authentication required.';
  if (code === 'FORBIDDEN') return 'You do not have permission to perform this action.';
  if (code === 'NOT_FOUND') return 'Requested resource was not found.';
  if (code === 'CONFLICT') return 'Request conflicts with current state. Please refresh and retry.';
  if (code === 'VALIDATION_ERROR' || code === 'BAD_REQUEST') return 'Invalid request parameters.';
  return fallback;
}

export function assertNotExplicitFailure(res: unknown): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    const meta = res as { statusCode?: number; errorCode?: string };
    throw new ImportMigrationRequestError(safeApiError(res, 'Request failed'), meta.statusCode, meta.errorCode);
  }
}

export function unwrapImportPayload(res: unknown): unknown {
  assertNotExplicitFailure(res);
  if (res && typeof res === 'object' && 'data' in res) {
    const data = (res as { data?: unknown }).data;
    if (data !== undefined && data !== null) return data;
  }
  return res;
}

export function extractImportMigrationArray(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object') return null;
  const envelope = raw as Record<string, unknown>;
  if ('data' in envelope) {
    const data = envelope.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      const inner = data as Record<string, unknown>;
      if (Array.isArray(inner.items)) return inner.items;
      if (Array.isArray(inner.data)) return inner.data;
    }
  }
  if (Array.isArray(envelope.items)) return envelope.items;
  return null;
}

function normalizeBatchStatus(status: unknown): ImportBatchRecord['status'] {
  const s = String(status ?? 'VALIDATED').toUpperCase();
  if (s === 'COMMITTED') return 'COMPLETED';
  if (s === 'VALIDATING' || s === 'VALIDATED' || s === 'COMMITTING' || s === 'COMPLETED' || s === 'FAILED' || s === 'ROLLED_BACK') {
    return s;
  }
  return 'VALIDATED';
}

export function normalizeImportBatchRecord(raw: unknown): ImportBatchRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = String(r.id ?? '').trim();
  if (!id) return null;
  const tenantId = String(r.tenantId ?? r.libraryId ?? r.library_id ?? '').trim() || 'unknown';
  const totalRecords = Number(r.totalRecords ?? r.rowCount ?? 0);
  const status = normalizeBatchStatus(r.status);
  const parsed = ImportBatchRecordSchema.safeParse({
    id,
    batchNumber: String(r.batchNumber ?? r.batch_number ?? `MIG-${id.slice(0, 8).toUpperCase()}`),
    tenantId,
    tenantName: String(r.tenantName ?? r.tenant_name ?? tenantId),
    branchId: r.branchId ? String(r.branchId) : null,
    branchName: r.branchName ? String(r.branchName) : null,
    entityType: String(r.entityType ?? r.entity_type ?? 'MEMBERS'),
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
  });
  return parsed.success ? parsed.data : null;
}

export function triggerImportCsvDownload(csvText: string, fileName: string): void {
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
