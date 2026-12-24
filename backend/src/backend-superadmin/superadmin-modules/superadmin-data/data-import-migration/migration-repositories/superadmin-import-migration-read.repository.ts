// RESPONSIBILITY: Read-only PostgreSQL queries for superadmin-import-migration (list, detail, overview, error CSV, libraries).
// FLOW: SuperadminImportMigrationStoreRepository -> SuperadminImportMigrationReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminImportMigrationInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import {
  escapeCsvCell,
  type ImportBatchFilter,
  type ImportBatchRecord,
  type ImportBatchRow,
  type ImportErrorRow,
  type ImportOverviewMetrics,
  mapBatchRow,
  mapPgError,
  toNullableIso,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store-helpers.js';
import type { ImportBranchOption } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-types/superadmin-import-migration.types.js';

const BATCH_SELECT_COLUMNS =
  'b.id, b.library_id, l.name AS tenant_name, b.entity_type, b.row_count, b.status, b.requested_by, b.rolled_back_by, b.batch_number, b.original_file_name, b.file_size_bytes, b.duplicate_strategy, b.total_records, b.imported_records, b.failed_records, b.duplicate_records, b.rollback_snapshot_id, b.metadata, b.completed_at, b.created_at, b.updated_at, (SELECT COUNT(*)::bigint FROM public.superadmin_import_migration_errors e WHERE e.batch_id = b.id) AS error_count';

@Injectable()
export class SuperadminImportMigrationReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminImportMigrationInternalException('IMPORT.MIGRATION.DATASOURCE_UNAVAILABLE', 'Authoritative PostgreSQL DataSource is not initialized for import migration.');
    }
    return this.dataSource;
  }

  async listAsync(filter: ImportBatchFilter = {}): Promise<{ readonly items: readonly ImportBatchRecord[]; readonly total: number }> {
    const ds = this.assertDataSource();
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (filter.libraryId) { params.push(filter.libraryId); conditions.push(`b.library_id = $${params.length}`); }
    if (filter.entityType) { params.push(filter.entityType); conditions.push(`b.entity_type = $${params.length}`); }
    if (filter.status) {
      if (filter.status === 'COMPLETED' || filter.status === 'COMMITTED') conditions.push(`b.status IN ('COMPLETED', 'COMMITTED')`);
      else { params.push(filter.status); conditions.push(`b.status = $${params.length}`); }
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;
    try {
      const [countRows, rows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::bigint AS total FROM public.superadmin_import_migration_batches b ${whereClause}`, params) as Promise<ReadonlyArray<{ total: string | number }>>,
        ds.query(
          `SELECT ${BATCH_SELECT_COLUMNS} FROM public.superadmin_import_migration_batches b
           LEFT JOIN public.libraries l ON l.id::text = b.library_id AND l.deleted_at IS NULL
           ${whereClause} ORDER BY b.created_at DESC, b.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset],
        ) as Promise<ImportBatchRow[]>,
      ]);
      return { items: rows.map((row) => mapBatchRow(row)), total: Number(countRows[0]?.total ?? 0) };
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.QUERY_FAILED', 'Failed to query import migration batches from PostgreSQL.');
    }
  }

  async findByIdAsync(batchId: string): Promise<ImportBatchRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT ${BATCH_SELECT_COLUMNS} FROM public.superadmin_import_migration_batches b
         LEFT JOIN public.libraries l ON l.id::text = b.library_id AND l.deleted_at IS NULL
         WHERE b.id = $1 LIMIT 1`,
        [batchId],
      )) as ImportBatchRow[];
      return rows[0] ? mapBatchRow(rows[0]) : null;
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.QUERY_FAILED', 'Failed to load import batch from PostgreSQL.');
    }
  }

  async getOverviewAsync(): Promise<ImportOverviewMetrics> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT COUNT(*)::bigint AS total_batches,
           COUNT(*) FILTER (WHERE status = 'VALIDATED')::bigint AS validated_batches,
           COUNT(*) FILTER (WHERE status IN ('COMPLETED', 'COMMITTED'))::bigint AS committed_batches,
           COUNT(*) FILTER (WHERE status = 'ROLLED_BACK')::bigint AS rolled_back_batches,
           COUNT(*) FILTER (WHERE status = 'FAILED')::bigint AS failed_batches,
           COALESCE(SUM(COALESCE(imported_records, row_count)) FILTER (WHERE status IN ('COMPLETED', 'COMMITTED')), 0)::bigint AS total_records_ingested,
           COUNT(*) FILTER (WHERE status IN ('COMPLETED', 'COMMITTED') AND rollback_snapshot_id IS NOT NULL)::bigint AS active_snapshots_count,
           MAX(COALESCE(completed_at, updated_at)) AS last_migration_at
         FROM public.superadmin_import_migration_batches`,
      )) as ReadonlyArray<Record<string, unknown>>;
      const row = rows[0] ?? {};
      const totalBatches = Number(row.total_batches ?? 0);
      const committedBatches = Number(row.committed_batches ?? 0);
      return {
        totalBatches,
        validatedBatches: Number(row.validated_batches ?? 0),
        committedBatches,
        rolledBackBatches: Number(row.rolled_back_batches ?? 0),
        failedBatches: Number(row.failed_batches ?? 0),
        totalBatchesRun: totalBatches,
        totalRecordsIngested: Number(row.total_records_ingested ?? 0),
        lastMigrationAt: toNullableIso(row.last_migration_at as Date | string | null | undefined),
        activeRollbackSnapshotsCount: row.active_snapshots_count !== undefined ? Number(row.active_snapshots_count) : committedBatches,
      };
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.OVERVIEW_FAILED', 'Failed to load import migration overview from PostgreSQL.');
    }
  }

  async listErrorsCsvAsync(batchId?: string): Promise<string> {
    const ds = this.assertDataSource();
    try {
      const params: unknown[] = [];
      const whereClause = batchId ? (params.push(batchId), 'WHERE batch_id = $1') : '';
      const rows = (await ds.query(
        `SELECT batch_id, row_number, field_name, error_code, error_message, severity, duplicate_identifier, created_at
         FROM public.superadmin_import_migration_errors ${whereClause}
         ORDER BY created_at DESC, row_number ASC, id ASC LIMIT 5000`,
        params,
      )) as ImportErrorRow[];
      const header = 'batchId,rowNumber,fieldName,errorCode,severity,errorMessage,duplicateIdentifier,createdAt';
      const lines = rows.map((row) => [
        escapeCsvCell(String(row.batch_id)), String(Number(row.row_number)), escapeCsvCell(String(row.field_name)),
        escapeCsvCell(String(row.error_code)), escapeCsvCell(String(row.severity ?? 'ERROR')),
        escapeCsvCell(String(row.error_message)), escapeCsvCell(String(row.duplicate_identifier ?? '')),
        escapeCsvCell(toNullableIso(row.created_at) ?? String(row.created_at ?? '')),
      ].join(','));
      return [header, ...lines].join('\n');
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.ERRORS_CSV_FAILED', 'Failed to export import migration errors CSV from PostgreSQL.');
    }
  }

  async listLibrariesAsync(): Promise<ReadonlyArray<{ id: string; name: string; code: string; status: string }>> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, name, code, status FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 200`,
      )) as Array<{ id: unknown; name: unknown; code: unknown; status: unknown }>;
      return rows.map((row) => ({ id: String(row.id ?? ''), name: String(row.name ?? ''), code: String(row.code ?? ''), status: String(row.status ?? 'ACTIVE') }));
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.LIBRARIES_QUERY_FAILED', 'Failed to query platform libraries from PostgreSQL.');
    }
  }

  async libraryExistsAsync(libraryId: string): Promise<boolean> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(`SELECT id::text AS id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [libraryId])) as Array<{ id?: unknown }>;
      return rows.length > 0 && String(rows[0]?.id ?? '') === libraryId;
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.LIBRARIES_QUERY_FAILED', 'Failed to verify target library in PostgreSQL.');
    }
  }

  async listBranchesAsync(libraryId?: string): Promise<readonly ImportBranchOption[]> {
    const ds = this.assertDataSource();
    try {
      const params: unknown[] = [];
      const libFilter = libraryId ? (params.push(libraryId), 'AND b.library_id = $1::uuid') : '';
      const rows = (await ds.query(
        `SELECT b.id::text AS id, b.library_id::text AS library_id, b.name, COALESCE(b.code, '') AS code, b.status
         FROM public.branches b WHERE b.deleted_at IS NULL ${libFilter} ORDER BY b.name ASC, b.id ASC LIMIT 200`,
        params,
      )) as Array<{ id: unknown; library_id: unknown; name: unknown; code: unknown; status: unknown }>;
      return rows.map((r) => ({ id: String(r.id), libraryId: String(r.library_id), name: String(r.name), code: String(r.code ?? ''), status: String(r.status ?? 'active') }));
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.BRANCHES_QUERY_FAILED', 'Failed to query library branches from PostgreSQL.');
    }
  }

  async branchBelongsToLibraryAsync(branchId: string, libraryId: string): Promise<{ exists: boolean; name: string | null }> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT b.name FROM public.branches b WHERE b.id = $1::uuid AND b.library_id = $2::uuid AND b.deleted_at IS NULL LIMIT 1`,
        [branchId, libraryId],
      )) as Array<{ name?: unknown }>;
      return rows[0] ? { exists: true, name: String(rows[0].name ?? '') } : { exists: false, name: null };
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.BRANCHES_QUERY_FAILED', 'Failed to verify target branch in PostgreSQL.');
    }
  }
}
