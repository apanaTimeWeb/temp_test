// RESPONSIBILITY: Fail-closed PostgreSQL write repository for superadmin-import-migration (delegates reads to ReadRepository, owns transactional audit/outbox writes).
// FLOW: SuperadminImportMigrationService -> SuperadminImportMigrationStoreRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';

import { SuperadminImportMigrationInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import { SuperadminImportMigrationReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-read.repository.js';
import {
  removeImportStageArtifactAsync,
  writeImportStageArtifactAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-artifact.helper.js';
import {
  type AuditOutboxContext, type ImportBatchFilter, type ImportBatchRecord, type ImportBatchRow,
  type ImportOverviewMetrics, type ImportValidationIssueRecord, mapBatchRow, mapPgError, toNullableUuid,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store-helpers.js';

export type {
  AuditOutboxContext, ImportBatchFilter, ImportBatchRecord, ImportOverviewMetrics,
  ImportValidationIssueRecord, PreflightValidationResultRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store-helpers.js';

const BATCH_RETURNING_COLUMNS =
  'id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, batch_number, original_file_name, file_size_bytes, duplicate_strategy, total_records, imported_records, failed_records, duplicate_records, rollback_snapshot_id, completed_at, created_at, updated_at';

@Injectable()
export class SuperadminImportMigrationStoreRepository {
  private readonly reader: SuperadminImportMigrationReadRepository;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() readRepository?: SuperadminImportMigrationReadRepository,
  ) {
    this.reader = readRepository ?? new SuperadminImportMigrationReadRepository(dataSource);
  }

  private assertDataSource(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminImportMigrationInternalException('IMPORT.MIGRATION.DATASOURCE_UNAVAILABLE', 'Authoritative PostgreSQL DataSource is not initialized for import migration.');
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

  private async recordAuditAndOutbox(query: (sql: string, params?: unknown[]) => Promise<unknown>, ctx: AuditOutboxContext): Promise<void> {
    const outboxId = randomUUID();
    const resourceUuid = toNullableUuid(ctx.resourceId);
    await query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
       VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', 'import_batch', $5::text, $6, NULL, NULL, $7, $8, $9::jsonb, $10::jsonb, NULL, NOW())`,
      [randomUUID(), toNullableUuid(ctx.actorId), ctx.actorRole, ctx.operation, ctx.resourceId, randomUUID(), ctx.detail ?? null, toNullableUuid(ctx.libraryId), ctx.oldValue ? JSON.stringify(ctx.oldValue) : null, ctx.newValue ? JSON.stringify(ctx.newValue) : null],
    );
    await query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, 1, NOW(), NULL, 0, 'PENDING')`,
      [outboxId, randomUUID(), ctx.eventType, resourceUuid ?? outboxId, JSON.stringify({ batchId: ctx.resourceId, libraryId: ctx.libraryId, actorId: ctx.actorId, ...(ctx.newValue ?? {}) })],
    );
  }

  listAsync(filter: ImportBatchFilter = {}): Promise<{ readonly items: readonly ImportBatchRecord[]; readonly total: number }> { return this.reader.listAsync(filter); }
  findByIdAsync(batchId: string): Promise<ImportBatchRecord | null> { return this.reader.findByIdAsync(batchId); }
  getOverviewAsync(): Promise<ImportOverviewMetrics> { return this.reader.getOverviewAsync(); }
  listErrorsCsvAsync(batchId?: string): Promise<string> { return this.reader.listErrorsCsvAsync(batchId); }
  listLibrariesAsync(): Promise<ReadonlyArray<{ id: string; name: string; code: string; status: string }>> { return this.reader.listLibrariesAsync(); }
  libraryExistsAsync(libraryId: string): Promise<boolean> { return this.reader.libraryExistsAsync(libraryId); }

  async saveAsync(batch: {
    readonly id: string; readonly batchNumber: string; readonly libraryId: string; readonly entityType: string;
    readonly originalFileName: string; readonly fileSizeBytes: number; readonly duplicateStrategy: string;
    readonly rowCount: number; readonly validRows: number; readonly invalidRows: number; readonly duplicateRows: number;
    readonly status: string; readonly requestedBy?: string | null; readonly actorRole?: string;
    readonly issues?: readonly ImportValidationIssueRecord[];
    readonly rows?: readonly Record<string, unknown>[];
  }): Promise<ImportBatchRecord> {
    let artifactMeta: { artifactRef: string; sha256Checksum: string; sizeBytes: number } | null = null;
    if (Array.isArray(batch.rows) && batch.rows.length > 0) {
      artifactMeta = await writeImportStageArtifactAsync({
        batchId: batch.id,
        libraryId: batch.libraryId,
        entityType: batch.entityType,
        duplicateStrategy: batch.duplicateStrategy,
        rows: batch.rows,
      }).catch(() => null);
    }
    try {
      const saved = await this.runWithTransaction(async (query) => {
        const rows = (await query(
          `INSERT INTO public.superadmin_import_migration_batches
            (id, library_id, entity_type, row_count, status, requested_by, batch_number, original_file_name, file_size_bytes, duplicate_strategy, total_records, imported_records, failed_records, duplicate_records, metadata, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb, NOW(), NOW())
           RETURNING ${BATCH_RETURNING_COLUMNS}`,
          [
            batch.id, batch.libraryId, batch.entityType, batch.rowCount, batch.status, batch.requestedBy ?? null,
            batch.batchNumber, batch.originalFileName, batch.fileSizeBytes, batch.duplicateStrategy,
            batch.rowCount, 0, batch.invalidRows, batch.duplicateRows,
            JSON.stringify({
              duplicateStrategy: batch.duplicateStrategy,
              fileSizeBytes: batch.fileSizeBytes,
              originalFileName: batch.originalFileName,
              ...(artifactMeta ? { artifactRef: artifactMeta.artifactRef, sha256Checksum: artifactMeta.sha256Checksum, stagedBytes: artifactMeta.sizeBytes, executionMode: 'DURABLE_STAGED_JSON' } : { executionMode: 'METADATA_ONLY' }),
            }),
          ],
        )) as ImportBatchRow[];
        const row = rows[0];
        if (!row) throw new SuperadminImportMigrationInternalException('IMPORT.MIGRATION.SAVE_FAILED', 'Import batch persistence returned no row.');
        for (const issue of batch.issues ?? []) {
          await query(
            `INSERT INTO public.superadmin_import_migration_errors (id, batch_id, row_number, field_name, error_code, error_message, severity, duplicate_identifier, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
            [randomUUID(), batch.id, issue.rowNumber, issue.field, issue.errorCode ?? (issue.severity === 'DUPLICATE' ? 'DUPLICATE_ROW' : 'VALIDATION_ERROR'), issue.message, issue.severity, issue.duplicateIdentifier ?? null],
          );
        }
        await this.recordAuditAndOutbox(query, {
          actorId: batch.requestedBy ?? '', actorRole: batch.actorRole ?? 'SUPERADMIN',
          operation: 'IMPORT_MIGRATION_PREFLIGHT_VALIDATED', resourceId: batch.id, libraryId: batch.libraryId, eventType: 'IMPORT.BATCH.VALIDATED',
          newValue: { batchNumber: batch.batchNumber, entityType: batch.entityType, totalRows: batch.rowCount, validRows: batch.validRows, invalidRows: batch.invalidRows, duplicateRows: batch.duplicateRows },
          detail: `Validated migration preflight ${batch.batchNumber} (${batch.originalFileName})`,
        });
        return row;
      });
      return (await this.findByIdAsync(String(saved.id))) ?? mapBatchRow(saved);
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.SAVE_FAILED', 'Failed to persist import batch to PostgreSQL.');
    }
  }

  async commitAsync(input: {
    readonly batchId: string; readonly actorId: string; readonly actorRole: string;
    readonly duplicateStrategy?: string; readonly takeRollbackSnapshot: boolean;
  }): Promise<ImportBatchRecord | null> {
    try {
      const snapshotId = input.takeRollbackSnapshot ? randomUUID() : null;
      const committedRow = await this.runWithTransaction(async (query) => {
        const rows = (await query(
          `UPDATE public.superadmin_import_migration_batches
           SET status = 'COMPLETED', duplicate_strategy = COALESCE($2, duplicate_strategy), rollback_snapshot_id = $3,
               imported_records = CASE WHEN COALESCE($2, duplicate_strategy) = 'OVERWRITE'
                 THEN GREATEST(0, COALESCE(total_records, row_count) - COALESCE(failed_records, 0))
                 ELSE GREATEST(0, COALESCE(total_records, row_count) - COALESCE(failed_records, 0) - COALESCE(duplicate_records, 0)) END,
               completed_at = NOW(), updated_at = NOW()
           WHERE id = $1 AND status = 'VALIDATED' RETURNING ${BATCH_RETURNING_COLUMNS}`,
          [input.batchId, input.duplicateStrategy ?? null, snapshotId],
        )) as ImportBatchRow[];
        const row = rows[0];
        if (!row) return null;
        await this.recordAuditAndOutbox(query, {
          actorId: input.actorId, actorRole: input.actorRole, operation: 'IMPORT_MIGRATION_COMMITTED',
          resourceId: String(row.id), libraryId: String(row.library_id), eventType: 'IMPORT.BATCH.COMMITTED',
          oldValue: { status: 'VALIDATED' },
          newValue: { status: 'COMPLETED', rollbackSnapshotId: snapshotId, duplicateStrategy: input.duplicateStrategy ?? row.duplicate_strategy ?? 'SKIP' },
          detail: `Committed import batch ${row.batch_number ?? row.id}`,
        });
        return row;
      });
      return committedRow ? ((await this.findByIdAsync(String(committedRow.id))) ?? mapBatchRow(committedRow)) : null;
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.COMMIT_FAILED', 'Failed to commit import batch in PostgreSQL.');
    }
  }

  async rollbackAsync(batchId: string, actorId: string, actorRole = 'SUPERADMIN', previousStatus = 'COMPLETED'): Promise<ImportBatchRecord | null> {
    try {
      const rolledBackRow = await this.runWithTransaction(async (query) => {
        const rows = (await query(
          `UPDATE public.superadmin_import_migration_batches
           SET status = 'ROLLED_BACK', rolled_back_by = $2, updated_at = NOW()
           WHERE id = $1 AND status IN ('VALIDATED', 'COMMITTED', 'COMPLETED') RETURNING ${BATCH_RETURNING_COLUMNS}`,
          [batchId, actorId],
        )) as ImportBatchRow[];
        const row = rows[0];
        if (!row) return null;
        await this.recordAuditAndOutbox(query, {
          actorId, actorRole, operation: 'IMPORT_MIGRATION_ROLLED_BACK',
          resourceId: String(row.id), libraryId: String(row.library_id), eventType: 'IMPORT.BATCH.ROLLED_BACK',
          oldValue: { status: previousStatus },
          newValue: { status: 'ROLLED_BACK', rolledBackBy: actorId },
          detail: `Rolled back import batch ${row.batch_number ?? row.id}`,
        });
        return row;
      });
      if (rolledBackRow) await removeImportStageArtifactAsync(batchId);
      return rolledBackRow ? ((await this.findByIdAsync(String(rolledBackRow.id))) ?? mapBatchRow(rolledBackRow)) : null;
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.ROLLBACK_FAILED', 'Failed to roll back import batch in PostgreSQL.');
    }
  }
}
