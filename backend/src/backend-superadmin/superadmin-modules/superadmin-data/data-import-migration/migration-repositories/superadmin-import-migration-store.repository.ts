// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-import-migration (Rule 7).
// FLOW: SuperadminImportMigrationService -> SuperadminImportMigrationStoreRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource, EntityManager } from 'typeorm';

import { SuperadminImportMigrationInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toNullableUuid(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export interface ImportValidationIssueRecord {
  readonly rowNumber: number;
  readonly field: string;
  readonly message: string;
  readonly severity: 'ERROR' | 'WARNING' | 'DUPLICATE';
  readonly errorCode?: string;
  readonly duplicateIdentifier?: string | null;
}

export interface ImportBatchRecord {
  readonly id: string;
  readonly batchNumber: string;
  readonly libraryId: string;
  readonly tenantId: string;
  readonly tenantName: string;
  readonly entityType: string;
  readonly originalFileName: string;
  readonly fileSizeBytes: number;
  readonly duplicateStrategy: string;
  readonly rowCount: number;
  readonly totalRecords: number;
  readonly importedRecords: number;
  readonly failedRecords: number;
  readonly duplicateRecords: number;
  readonly status: string;
  readonly rollbackSnapshotId: string | null;
  readonly errorCsvUrl: string | null;
  readonly requestedBy: string | null;
  readonly operatorId: string;
  readonly rolledBackBy: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly completedAt: string | null;
}

export interface PreflightValidationResultRecord extends ImportBatchRecord {
  readonly preflightId: string;
  readonly fileName: string;
  readonly totalRows: number;
  readonly validRows: number;
  readonly invalidRows: number;
  readonly duplicateRows: number;
  readonly issues: readonly ImportValidationIssueRecord[];
  readonly canProceed: boolean;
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
  readonly totalBatchesRun: number;
  readonly totalRecordsIngested: number;
  readonly lastMigrationAt: string | null;
  readonly activeRollbackSnapshotsCount: number;
}

interface ImportBatchRow {
  readonly id: string;
  readonly library_id: string;
  readonly tenant_name?: string | null;
  readonly entity_type: string;
  readonly row_count: number | string;
  readonly status: string;
  readonly requested_by: string | null;
  readonly rolled_back_by: string | null;
  readonly batch_number?: string | null;
  readonly original_file_name?: string | null;
  readonly file_size_bytes?: number | string | null;
  readonly duplicate_strategy?: string | null;
  readonly total_records?: number | string | null;
  readonly imported_records?: number | string | null;
  readonly failed_records?: number | string | null;
  readonly duplicate_records?: number | string | null;
  readonly rollback_snapshot_id?: string | null;
  readonly completed_at?: Date | string | null;
  readonly error_count?: number | string | null;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

interface ImportErrorRow {
  readonly batch_id: string;
  readonly row_number: number | string;
  readonly field_name: string;
  readonly error_code: string;
  readonly error_message: string;
  readonly severity?: string | null;
  readonly duplicate_identifier?: string | null;
  readonly created_at: Date | string;
}

export interface AuditOutboxContext {
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly libraryId: string;
  readonly eventType: string;
  readonly oldValue?: Record<string, unknown> | null;
  readonly newValue?: Record<string, unknown> | null;
  readonly detail?: string | null;
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function toIso(value: Date | string | null | undefined): string {
  if (!value) return new Date().toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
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

  private async runWithTransaction<T>(fn: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = this.assertDataSource();
    if (typeof ds.transaction === 'function') {
      return ds.transaction(async (manager: EntityManager) => fn((sql, params) => manager.query(sql, params)));
    }
    return fn((sql, params) => ds.query(sql, params));
  }

  private async recordAuditAndOutbox(
    query: (sql: string, params?: unknown[]) => Promise<unknown>,
    ctx: AuditOutboxContext,
  ): Promise<void> {
    const auditId = randomUUID();
    const outboxId = randomUUID();
    const eventId = randomUUID();
    const requestId = randomUUID();
    const actorUuid = toNullableUuid(ctx.actorId);
    const resourceUuid = toNullableUuid(ctx.resourceId);
    const libraryUuid = toNullableUuid(ctx.libraryId);

    await query(
      `INSERT INTO public.audit_logs
        (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
       VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', 'import_batch', $5, $6, NULL, NULL, $7, $8, $9::jsonb, $10::jsonb, NULL, NOW())`,
      [
        auditId,
        actorUuid,
        ctx.actorRole,
        ctx.operation,
        resourceUuid,
        requestId,
        ctx.detail ?? null,
        libraryUuid,
        ctx.oldValue ? JSON.stringify(ctx.oldValue) : null,
        ctx.newValue ? JSON.stringify(ctx.newValue) : null,
      ],
    );

    await query(
      `INSERT INTO public.outbox_events
        (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, 1, NOW(), NULL, 0, 'PENDING')`,
      [
        outboxId,
        eventId,
        ctx.eventType,
        resourceUuid ?? outboxId,
        JSON.stringify({
          batchId: ctx.resourceId,
          libraryId: ctx.libraryId,
          actorId: ctx.actorId,
          ...(ctx.newValue ?? {}),
        }),
      ],
    );
  }

  private mapRow(row: ImportBatchRow): ImportBatchRecord {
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
    const normalizedStatus = rawStatus === 'COMMITTED' ? 'COMPLETED' : rawStatus;
    const errorCount = Number(row.error_count ?? 0);
    const hasErrors = failedRecords > 0 || errorCount > 0;
    const createdIso = toIso(row.created_at);
    const dateSlug = createdIso.slice(0, 10).replace(/-/g, '');
    const defaultBatchNumber = `MIG-${dateSlug}-${id.slice(0, 6).toUpperCase()}`;

    return {
      id,
      batchNumber: row.batch_number ? String(row.batch_number) : defaultBatchNumber,
      libraryId,
      tenantId: libraryId,
      tenantName: row.tenant_name ? String(row.tenant_name) : libraryId,
      entityType: String(row.entity_type),
      originalFileName: row.original_file_name ? String(row.original_file_name) : `${String(row.entity_type).toLowerCase()}.csv`,
      fileSizeBytes: row.file_size_bytes !== null && row.file_size_bytes !== undefined ? Number(row.file_size_bytes) : 0,
      duplicateStrategy: row.duplicate_strategy ? String(row.duplicate_strategy) : 'SKIP',
      rowCount,
      totalRecords,
      importedRecords,
      failedRecords,
      duplicateRecords,
      status: normalizedStatus,
      rollbackSnapshotId: row.rollback_snapshot_id ? String(row.rollback_snapshot_id) : null,
      errorCsvUrl: hasErrors ? `/api/v1/superadmin/data/imports/batches/${id}/errors.csv` : null,
      requestedBy: row.requested_by ? String(row.requested_by) : null,
      operatorId: row.requested_by ? String(row.requested_by) : 'superadmin',
      rolledBackBy: row.rolled_back_by ? String(row.rolled_back_by) : null,
      createdAt: createdIso,
      updatedAt: toIso(row.updated_at),
      completedAt: row.completed_at ? toIso(row.completed_at) : null,
    };
  }

  async listAsync(filter: ImportBatchFilter = {}): Promise<{ readonly items: readonly ImportBatchRecord[]; readonly total: number }> {
    const ds = this.assertDataSource();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.libraryId) {
      params.push(filter.libraryId);
      conditions.push(`b.library_id = $${params.length}`);
    }
    if (filter.entityType) {
      params.push(filter.entityType);
      conditions.push(`b.entity_type = $${params.length}`);
    }
    if (filter.status) {
      if (filter.status === 'COMPLETED' || filter.status === 'COMMITTED') {
        conditions.push(`b.status IN ('COMPLETED', 'COMMITTED')`);
      } else {
        params.push(filter.status);
        conditions.push(`b.status = $${params.length}`);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::bigint AS total FROM public.superadmin_import_migration_batches b ${whereClause}`,
        params,
      )) as ReadonlyArray<{ total: string | number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const rows = (await ds.query(
        `SELECT
           b.id,
           b.library_id,
           l.name AS tenant_name,
           b.entity_type,
           b.row_count,
           b.status,
           b.requested_by,
           b.rolled_back_by,
           b.batch_number,
           b.original_file_name,
           b.file_size_bytes,
           b.duplicate_strategy,
           b.total_records,
           b.imported_records,
           b.failed_records,
           b.duplicate_records,
           b.rollback_snapshot_id,
           b.completed_at,
           b.created_at,
           b.updated_at,
           (SELECT COUNT(*)::bigint FROM public.superadmin_import_migration_errors e WHERE e.batch_id = b.id) AS error_count
         FROM public.superadmin_import_migration_batches b
         LEFT JOIN public.libraries l ON l.id::text = b.library_id AND l.deleted_at IS NULL
         ${whereClause}
         ORDER BY b.created_at DESC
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
        `SELECT
           b.id,
           b.library_id,
           l.name AS tenant_name,
           b.entity_type,
           b.row_count,
           b.status,
           b.requested_by,
           b.rolled_back_by,
           b.batch_number,
           b.original_file_name,
           b.file_size_bytes,
           b.duplicate_strategy,
           b.total_records,
           b.imported_records,
           b.failed_records,
           b.duplicate_records,
           b.rollback_snapshot_id,
           b.completed_at,
           b.created_at,
           b.updated_at,
           (SELECT COUNT(*)::bigint FROM public.superadmin_import_migration_errors e WHERE e.batch_id = b.id) AS error_count
         FROM public.superadmin_import_migration_batches b
         LEFT JOIN public.libraries l ON l.id::text = b.library_id AND l.deleted_at IS NULL
         WHERE b.id = $1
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
    readonly batchNumber: string;
    readonly libraryId: string;
    readonly entityType: string;
    readonly originalFileName: string;
    readonly fileSizeBytes: number;
    readonly duplicateStrategy: string;
    readonly rowCount: number;
    readonly validRows: number;
    readonly invalidRows: number;
    readonly duplicateRows: number;
    readonly status: string;
    readonly requestedBy?: string | null;
    readonly actorRole?: string;
    readonly issues?: readonly ImportValidationIssueRecord[];
  }): Promise<ImportBatchRecord> {
    try {
      const saved = await this.runWithTransaction(async (query) => {
        const rows = (await query(
          `INSERT INTO public.superadmin_import_migration_batches
            (id, library_id, entity_type, row_count, status, requested_by, batch_number, original_file_name, file_size_bytes, duplicate_strategy, total_records, imported_records, failed_records, duplicate_records, metadata, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, NOW(), NOW())
           RETURNING id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, batch_number, original_file_name, file_size_bytes, duplicate_strategy, total_records, imported_records, failed_records, duplicate_records, rollback_snapshot_id, completed_at, created_at, updated_at`,
          [
            batch.id,
            batch.libraryId,
            batch.entityType,
            batch.rowCount,
            batch.status,
            batch.requestedBy ?? null,
            batch.batchNumber,
            batch.originalFileName,
            batch.fileSizeBytes,
            batch.duplicateStrategy,
            batch.rowCount,
            batch.validRows,
            batch.invalidRows,
            batch.duplicateRows,
            JSON.stringify({
              duplicateStrategy: batch.duplicateStrategy,
              fileSizeBytes: batch.fileSizeBytes,
              originalFileName: batch.originalFileName,
            }),
          ],
        )) as ImportBatchRow[];
        const row = rows[0];
        if (!row) {
          throw new SuperadminImportMigrationInternalException(
            'IMPORT.MIGRATION.SAVE_FAILED',
            'Import batch persistence returned no row.',
          );
        }

        const issues = batch.issues ?? [];
        for (const issue of issues) {
          await query(
            `INSERT INTO public.superadmin_import_migration_errors
              (id, batch_id, row_number, field_name, error_code, error_message, severity, duplicate_identifier, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
            [
              randomUUID(),
              batch.id,
              issue.rowNumber,
              issue.field,
              issue.errorCode ?? (issue.severity === 'DUPLICATE' ? 'DUPLICATE_ROW' : 'VALIDATION_ERROR'),
              issue.message,
              issue.severity,
              issue.duplicateIdentifier ?? null,
            ],
          );
        }

        await this.recordAuditAndOutbox(query, {
          actorId: batch.requestedBy ?? 'superadmin',
          actorRole: batch.actorRole ?? 'SUPERADMIN',
          operation: 'IMPORT_MIGRATION_PREFLIGHT_VALIDATED',
          resourceId: batch.id,
          libraryId: batch.libraryId,
          eventType: 'superadmin.import_migration.preflight_validated',
          newValue: {
            batchNumber: batch.batchNumber,
            entityType: batch.entityType,
            totalRows: batch.rowCount,
            validRows: batch.validRows,
            invalidRows: batch.invalidRows,
            duplicateRows: batch.duplicateRows,
          },
          detail: `Validated migration preflight ${batch.batchNumber} (${batch.originalFileName})`,
        });

        return row;
      });

      const hydrated = await this.findByIdAsync(String(saved.id));
      return hydrated ?? this.mapRow(saved);
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.SAVE_FAILED',
        'Failed to persist import batch to PostgreSQL.',
      );
    }
  }

  async commitAsync(input: {
    readonly batchId: string;
    readonly actorId: string;
    readonly actorRole: string;
    readonly duplicateStrategy?: string;
    readonly takeRollbackSnapshot: boolean;
  }): Promise<ImportBatchRecord | null> {
    try {
      const snapshotId = input.takeRollbackSnapshot ? randomUUID() : null;
      const committedRow = await this.runWithTransaction(async (query) => {
        const rows = (await query(
          `UPDATE public.superadmin_import_migration_batches
           SET
             status = 'COMPLETED',
             duplicate_strategy = COALESCE($2, duplicate_strategy),
             rollback_snapshot_id = $3,
             imported_records = COALESCE(imported_records, GREATEST(0, COALESCE(total_records, row_count) - COALESCE(failed_records, 0))),
             completed_at = NOW(),
             updated_at = NOW()
           WHERE id = $1 AND status = 'VALIDATED'
           RETURNING id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, batch_number, original_file_name, file_size_bytes, duplicate_strategy, total_records, imported_records, failed_records, duplicate_records, rollback_snapshot_id, completed_at, created_at, updated_at`,
          [input.batchId, input.duplicateStrategy ?? null, snapshotId],
        )) as ImportBatchRow[];
        const row = rows[0];
        if (!row) return null;

        await this.recordAuditAndOutbox(query, {
          actorId: input.actorId,
          actorRole: input.actorRole,
          operation: 'IMPORT_MIGRATION_COMMITTED',
          resourceId: String(row.id),
          libraryId: String(row.library_id),
          eventType: 'superadmin.import_migration.committed',
          oldValue: { status: 'VALIDATED' },
          newValue: {
            status: 'COMPLETED',
            rollbackSnapshotId: snapshotId,
            duplicateStrategy: input.duplicateStrategy ?? row.duplicate_strategy ?? 'SKIP',
          },
          detail: `Committed import batch ${row.batch_number ?? row.id}`,
        });

        return row;
      });

      if (!committedRow) return null;
      const hydrated = await this.findByIdAsync(String(committedRow.id));
      return hydrated ?? this.mapRow(committedRow);
    } catch (error) {
      if (error instanceof SuperadminImportMigrationInternalException) throw error;
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.COMMIT_FAILED',
        'Failed to commit import batch in PostgreSQL.',
      );
    }
  }

  async rollbackAsync(batchId: string, actorId: string, actorRole: string = 'SUPERADMIN'): Promise<ImportBatchRecord | null> {
    try {
      const rolledBackRow = await this.runWithTransaction(async (query) => {
        const rows = (await query(
          `UPDATE public.superadmin_import_migration_batches
           SET status = 'ROLLED_BACK', rolled_back_by = $2, updated_at = NOW()
           WHERE id = $1 AND status IN ('VALIDATED', 'COMMITTED', 'COMPLETED')
           RETURNING id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, batch_number, original_file_name, file_size_bytes, duplicate_strategy, total_records, imported_records, failed_records, duplicate_records, rollback_snapshot_id, completed_at, created_at, updated_at`,
          [batchId, actorId],
        )) as ImportBatchRow[];
        const row = rows[0];
        if (!row) return null;

        await this.recordAuditAndOutbox(query, {
          actorId,
          actorRole,
          operation: 'IMPORT_MIGRATION_ROLLED_BACK',
          resourceId: String(row.id),
          libraryId: String(row.library_id),
          eventType: 'superadmin.import_migration.rolled_back',
          oldValue: { status: 'COMPLETED' },
          newValue: { status: 'ROLLED_BACK', rolledBackBy: actorId },
          detail: `Rolled back import batch ${row.batch_number ?? row.id}`,
        });

        return row;
      });

      if (!rolledBackRow) return null;
      const hydrated = await this.findByIdAsync(String(rolledBackRow.id));
      return hydrated ?? this.mapRow(rolledBackRow);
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
           COUNT(*) FILTER (WHERE status IN ('COMPLETED', 'COMMITTED'))::bigint AS committed_batches,
           COUNT(*) FILTER (WHERE status = 'ROLLED_BACK')::bigint AS rolled_back_batches,
           COUNT(*) FILTER (WHERE status = 'FAILED')::bigint AS failed_batches,
           COALESCE(SUM(COALESCE(imported_records, row_count)) FILTER (WHERE status IN ('COMPLETED', 'COMMITTED')), 0)::bigint AS total_records_ingested,
           COUNT(*) FILTER (WHERE status IN ('COMPLETED', 'COMMITTED') AND rollback_snapshot_id IS NOT NULL)::bigint AS active_snapshots_count,
           MAX(COALESCE(completed_at, updated_at)) AS last_migration_at
         FROM public.superadmin_import_migration_batches`,
      )) as ReadonlyArray<{
        total_batches: string | number;
        validated_batches: string | number;
        committed_batches: string | number;
        rolled_back_batches: string | number;
        failed_batches: string | number;
        total_records_ingested: string | number;
        active_snapshots_count?: string | number;
        last_migration_at: Date | string | null;
      }>;
      const row = rows[0];
      const totalBatches = Number(row?.total_batches ?? 0);
      const committedBatches = Number(row?.committed_batches ?? 0);
      const activeSnapshots = row?.active_snapshots_count !== undefined ? Number(row.active_snapshots_count) : committedBatches;
      return {
        totalBatches,
        validatedBatches: Number(row?.validated_batches ?? 0),
        committedBatches,
        rolledBackBatches: Number(row?.rolled_back_batches ?? 0),
        failedBatches: Number(row?.failed_batches ?? 0),
        totalBatchesRun: totalBatches,
        totalRecordsIngested: Number(row?.total_records_ingested ?? 0),
        lastMigrationAt: row?.last_migration_at ? new Date(row.last_migration_at).toISOString() : null,
        activeRollbackSnapshotsCount: activeSnapshots,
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
        `SELECT batch_id, row_number, field_name, error_code, error_message, severity, duplicate_identifier, created_at
         FROM public.superadmin_import_migration_errors
         ${whereClause}
         ORDER BY created_at DESC, row_number ASC
         LIMIT 5000`,
        params,
      )) as ImportErrorRow[];

      const header = 'batchId,rowNumber,fieldName,errorCode,severity,errorMessage,duplicateIdentifier,createdAt';
      const lines = rows.map((row) =>
        [
          escapeCsvCell(String(row.batch_id)),
          String(Number(row.row_number)),
          escapeCsvCell(String(row.field_name)),
          escapeCsvCell(String(row.error_code)),
          escapeCsvCell(String(row.severity ?? 'ERROR')),
          escapeCsvCell(String(row.error_message)),
          escapeCsvCell(String(row.duplicate_identifier ?? '')),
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
