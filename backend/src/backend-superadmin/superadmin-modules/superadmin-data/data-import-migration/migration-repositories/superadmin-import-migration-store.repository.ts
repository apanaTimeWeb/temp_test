// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-import-migration (Rule 7).
// FLOW: SuperadminImportMigrationService -> SuperadminImportMigrationStoreRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminImportMigrationInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';

export interface ImportBatchRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly entityType: string;
  readonly rowCount: number;
  readonly status: string;
  readonly requestedBy: string | null;
  readonly rolledBackBy: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ImportBatchFilter {
  readonly libraryId?: string;
  readonly entityType?: string;
  readonly status?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ImportOverviewMetrics {
  readonly totalBatches: number;
  readonly validatedBatches: number;
  readonly committedBatches: number;
  readonly rolledBackBatches: number;
  readonly failedBatches: number;
  readonly totalBatchesRun?: number;
  readonly totalRecordsIngested?: number;
  readonly lastMigrationAt?: string | null;
  readonly activeRollbackSnapshotsCount?: number;
}

interface ImportBatchRow {
  readonly id: string;
  readonly library_id: string;
  readonly entity_type: string;
  readonly row_count: number | string;
  readonly status: string;
  readonly requested_by: string | null;
  readonly rolled_back_by: string | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

interface ImportErrorRow {
  readonly batch_id: string;
  readonly row_number: number | string;
  readonly field_name: string;
  readonly error_code: string;
  readonly error_message: string;
  readonly created_at: Date | string;
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * superadmin-import-migration-store.repository implementation.
 */
@Injectable()
export class SuperadminImportMigrationStoreRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for import migration.',
      );
    }
    return this.dataSource;
  }

  private mapRow(row: ImportBatchRow): ImportBatchRecord {
    return {
      id: String(row.id),
      libraryId: String(row.library_id),
      entityType: String(row.entity_type),
      rowCount: Number(row.row_count),
      status: String(row.status),
      requestedBy: row.requested_by ? String(row.requested_by) : null,
      rolledBackBy: row.rolled_back_by ? String(row.rolled_back_by) : null,
      createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
      updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    };
  }

  async listAsync(filter: ImportBatchFilter = {}): Promise<{ readonly items: readonly ImportBatchRecord[]; readonly total: number }> {
    const ds = this.assertDataSource();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.libraryId) {
      params.push(filter.libraryId);
      conditions.push(`library_id = $${params.length}`);
    }
    if (filter.entityType) {
      params.push(filter.entityType);
      conditions.push(`entity_type = $${params.length}`);
    }
    if (filter.status) {
      params.push(filter.status);
      conditions.push(`status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::bigint AS total FROM public.superadmin_import_migration_batches ${whereClause}`,
        params,
      )) as ReadonlyArray<{ total: string | number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const rows = (await ds.query(
        `SELECT id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, created_at, updated_at
         FROM public.superadmin_import_migration_batches
         ${whereClause}
         ORDER BY created_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      )) as ImportBatchRow[];

      return { items: rows.map((row) => this.mapRow(row)), total };
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.QUERY_FAILED',
        'Failed to query import migration batches from PostgreSQL.',
      );
    }
  }

  async findByIdAsync(batchId: string): Promise<ImportBatchRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, created_at, updated_at
         FROM public.superadmin_import_migration_batches
         WHERE id = $1
         LIMIT 1`,
        [batchId],
      )) as ImportBatchRow[];
      const row = rows[0];
      return row ? this.mapRow(row) : null;
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.QUERY_FAILED',
        'Failed to load import batch from PostgreSQL.',
      );
    }
  }

  async saveAsync(batch: {
    readonly id: string;
    readonly libraryId: string;
    readonly entityType: string;
    readonly rowCount: number;
    readonly status: string;
    readonly requestedBy?: string | null;
  }): Promise<ImportBatchRecord> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_import_migration_batches
          (id, library_id, entity_type, row_count, status, requested_by, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
         RETURNING id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, created_at, updated_at`,
        [batch.id, batch.libraryId, batch.entityType, batch.rowCount, batch.status, batch.requestedBy ?? null],
      )) as ImportBatchRow[];
      const row = rows[0];
      if (!row) {
        throw new SuperadminImportMigrationInternalException(
          'IMPORT.MIGRATION.SAVE_FAILED',
          'Import batch persistence returned no row.',
        );
      }
      return this.mapRow(row);
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.SAVE_FAILED',
        'Failed to persist import batch to PostgreSQL.',
      );
    }
  }

  async commitAsync(batchId: string): Promise<ImportBatchRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `UPDATE public.superadmin_import_migration_batches
         SET status = 'COMMITTED', updated_at = NOW()
         WHERE id = $1 AND status = 'VALIDATED'
         RETURNING id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, created_at, updated_at`,
        [batchId],
      )) as ImportBatchRow[];
      const row = rows[0];
      return row ? this.mapRow(row) : null;
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.COMMIT_FAILED',
        'Failed to commit import batch in PostgreSQL.',
      );
    }
  }

  async rollbackAsync(batchId: string, actorId: string): Promise<ImportBatchRecord | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `UPDATE public.superadmin_import_migration_batches
         SET status = 'ROLLED_BACK', rolled_back_by = $2, updated_at = NOW()
         WHERE id = $1 AND status IN ('VALIDATED', 'COMMITTED')
         RETURNING id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, created_at, updated_at`,
        [batchId, actorId],
      )) as ImportBatchRow[];
      const row = rows[0];
      return row ? this.mapRow(row) : null;
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.ROLLBACK_FAILED',
        'Failed to roll back import batch in PostgreSQL.',
      );
    }
  }

  async getOverviewAsync(): Promise<ImportOverviewMetrics> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT
           COUNT(*)::bigint AS total_batches,
           COUNT(*) FILTER (WHERE status = 'VALIDATED')::bigint AS validated_batches,
           COUNT(*) FILTER (WHERE status = 'COMMITTED')::bigint AS committed_batches,
           COUNT(*) FILTER (WHERE status = 'ROLLED_BACK')::bigint AS rolled_back_batches,
           COUNT(*) FILTER (WHERE status = 'FAILED')::bigint AS failed_batches,
           COALESCE(SUM(row_count) FILTER (WHERE status = 'COMMITTED'), 0)::bigint AS total_records_ingested,
           MAX(updated_at) AS last_migration_at
         FROM public.superadmin_import_migration_batches`,
      )) as ReadonlyArray<{
        total_batches: string | number;
        validated_batches: string | number;
        committed_batches: string | number;
        rolled_back_batches: string | number;
        failed_batches: string | number;
        total_records_ingested: string | number;
        last_migration_at: Date | string | null;
      }>;
      const row = rows[0];
      const totalBatches = Number(row?.total_batches ?? 0);
      const committedBatches = Number(row?.committed_batches ?? 0);
      return {
        totalBatches,
        validatedBatches: Number(row?.validated_batches ?? 0),
        committedBatches,
        rolledBackBatches: Number(row?.rolled_back_batches ?? 0),
        failedBatches: Number(row?.failed_batches ?? 0),
        totalBatchesRun: totalBatches,
        totalRecordsIngested: Number(row?.total_records_ingested ?? 0),
        lastMigrationAt: row?.last_migration_at ? new Date(row.last_migration_at).toISOString() : null,
        activeRollbackSnapshotsCount: committedBatches,
      };
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.OVERVIEW_FAILED',
        'Failed to load import migration overview from PostgreSQL.',
      );
    }
  }

  async listErrorsCsvAsync(batchId?: string): Promise<string> {
    const ds = this.assertDataSource();
    try {
      const params: unknown[] = [];
      const whereClause = batchId
        ? (() => {
            params.push(batchId);
            return 'WHERE batch_id = $1';
          })()
        : '';
      const rows = (await ds.query(
        `SELECT batch_id, row_number, field_name, error_code, error_message, created_at
         FROM public.superadmin_import_migration_errors
         ${whereClause}
         ORDER BY created_at DESC, row_number ASC
         LIMIT 5000`,
        params,
      )) as ImportErrorRow[];

      const header = 'batchId,rowNumber,fieldName,errorCode,errorMessage,createdAt';
      const lines = rows.map((row) =>
        [
          escapeCsvCell(String(row.batch_id)),
          String(Number(row.row_number)),
          escapeCsvCell(String(row.field_name)),
          escapeCsvCell(String(row.error_code)),
          escapeCsvCell(String(row.error_message)),
          escapeCsvCell(row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at)),
        ].join(','),
      );
      return [header, ...lines].join('\n');
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.ERRORS_CSV_FAILED',
        'Failed to export import migration errors CSV from PostgreSQL.',
      );
    }
  }

  /** Lists non-deleted platform libraries for migration tenant selection. */
  async listLibrariesAsync(): Promise<ReadonlyArray<{ id: string; name: string; code: string; status: string }>> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, name, code, status
         FROM public.libraries
         WHERE deleted_at IS NULL
         ORDER BY name ASC
         LIMIT 200`,
      )) as Array<{ id: unknown; name: unknown; code: unknown; status: unknown }>;
      return rows.map((row) => ({
        id: String(row.id ?? ''),
        name: String(row.name ?? ''),
        code: String(row.code ?? ''),
        status: String(row.status ?? 'ACTIVE'),
      }));
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.LIBRARIES_QUERY_FAILED',
        'Failed to query platform libraries from PostgreSQL.',
      );
    }
  }
}
