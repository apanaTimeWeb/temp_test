// RESPONSIBILITY: Row mappers, CSV formula-escape, timestamp and PG error mapping helpers for import-migration repositories.
// FLOW: read/store repositories -> superadmin-import-migration-store-helpers.ts

import {
  SuperadminImportMigrationConflictException,
  SuperadminImportMigrationInternalException,
  SuperadminImportMigrationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import type {
  ImportBatchRecord,
  ImportBatchRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-types/superadmin-import-migration.types.js';

export type {
  AuditOutboxContext,
  ImportBatchFilter,
  ImportBatchRecord,
  ImportBatchRow,
  ImportErrorRow,
  ImportOverviewMetrics,
  ImportValidationIssueRecord,
  PreflightValidationResultRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-types/superadmin-import-migration.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function toNullableUuid(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toNullableIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function toRequiredIso(value: Date | string | null | undefined, fieldName: string): string {
  const iso = toNullableIso(value);
  if (!iso) {
    throw new SuperadminImportMigrationInternalException('IMPORT.MIGRATION.CORRUPT_TIMESTAMP', `Import batch column ${fieldName} contains a missing or invalid timestamp.`);
  }
  return iso;
}

export function mapPgError(error: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (error instanceof SuperadminImportMigrationInternalException || error instanceof SuperadminImportMigrationConflictException || error instanceof SuperadminImportMigrationValidationException) {
    throw error;
  }
  const pgCode = (error as { code?: unknown; driverError?: { code?: unknown } } | null)?.code ?? (error as { driverError?: { code?: unknown } } | null)?.driverError?.code;
  if (pgCode === '23505') throw new SuperadminImportMigrationConflictException('IMPORT.MIGRATION.DUPLICATE_KEY', 'An import batch with the same unique identifier already exists.');
  if (pgCode === '22P02') throw new SuperadminImportMigrationValidationException('IMPORT.MIGRATION.INVALID_INPUT_SYNTAX', 'Invalid identifier or column value format for import migration query.');
  throw new SuperadminImportMigrationInternalException(fallbackCode, fallbackMessage);
}

/** Unwraps TypeORM/pg RETURNING results whether returned as `rows[]` or `[rows[], rowCount]`. */
export function unwrapReturningRows<T>(result: unknown): T[] {
  if (!Array.isArray(result)) return [];
  if (result.length === 2 && Array.isArray(result[0]) && typeof result[1] === 'number') return result[0] as T[];
  return result as T[];
}

/** Formats Zod issues cleanly without leaking raw JSON issue arrays. */
export function formatImportZodIssues(error: { readonly issues: ReadonlyArray<{ readonly path: readonly PropertyKey[]; readonly message: string }> }): string {
  return error.issues.map((i) => (i.path.length > 0 ? `${i.path.map(String).join('.')}: ${i.message}` : i.message)).join('; ');
}

export function mapBatchRow(row: ImportBatchRow): ImportBatchRecord {
  const id = String(row.id);
  const libraryId = String(row.library_id);
  const rowCount = Number(row.row_count ?? 0);
  const totalRecords = row.total_records !== null && row.total_records !== undefined ? Number(row.total_records) : rowCount;
  const failedRecords = row.failed_records !== null && row.failed_records !== undefined ? Number(row.failed_records) : 0;
  const duplicateRecords = row.duplicate_records !== null && row.duplicate_records !== undefined ? Number(row.duplicate_records) : 0;
  const importedRecords =
    row.imported_records !== null && row.imported_records !== undefined
      ? Number(row.imported_records)
      : row.status === 'COMPLETED' || row.status === 'COMMITTED'
        ? Math.max(0, totalRecords - failedRecords)
        : 0;
  const rawStatus = String(row.status);
  const createdIso = toRequiredIso(row.created_at, 'created_at');
  const requestedBy = row.requested_by ? String(row.requested_by) : null;
  const meta = (row.metadata && typeof row.metadata === 'object' ? row.metadata : {}) as Record<string, unknown>;
  return {
    id,
    batchNumber: row.batch_number ? String(row.batch_number) : `MIG-${createdIso.slice(0, 10).replace(/-/g, '')}-${id.slice(0, 6).toUpperCase()}`,
    libraryId,
    tenantId: libraryId,
    tenantName: row.tenant_name ? String(row.tenant_name) : libraryId,
    branchId: typeof meta.branchId === 'string' && meta.branchId ? meta.branchId : null,
    branchName: typeof meta.branchName === 'string' && meta.branchName ? meta.branchName : null,
    entityType: String(row.entity_type),
    originalFileName: row.original_file_name ? String(row.original_file_name) : `${String(row.entity_type).toLowerCase()}.csv`,
    fileSizeBytes: row.file_size_bytes !== null && row.file_size_bytes !== undefined ? Number(row.file_size_bytes) : 0,
    duplicateStrategy: row.duplicate_strategy ? String(row.duplicate_strategy) : 'SKIP',
    rowCount,
    totalRecords,
    importedRecords,
    failedRecords,
    duplicateRecords,
    status: rawStatus === 'COMMITTED' ? 'COMPLETED' : rawStatus,
    rollbackSnapshotId: row.rollback_snapshot_id ? String(row.rollback_snapshot_id) : null,
    errorCsvUrl: failedRecords > 0 || Number(row.error_count ?? 0) > 0 ? `/api/v1/superadmin/data/imports/batches/${id}/errors.csv` : null,
    executionMode: typeof meta.executionMode === 'string' && meta.executionMode ? meta.executionMode : 'LIVE_DB_TRANSACTION',
    requestedBy,
    operatorId: requestedBy ?? 'unknown',
    rolledBackBy: row.rolled_back_by ? String(row.rolled_back_by) : null,
    createdAt: createdIso,
    updatedAt: toRequiredIso(row.updated_at, 'updated_at'),
    completedAt: toNullableIso(row.completed_at),
  };
}
