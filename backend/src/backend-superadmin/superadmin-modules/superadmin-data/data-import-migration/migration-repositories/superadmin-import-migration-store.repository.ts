// RESPONSIBILITY: Fail-closed PostgreSQL write repository for superadmin-import-migration (real Reading Room commit/rollback + audit/outbox).
// FLOW: SuperadminImportMigrationService -> SuperadminImportMigrationStoreRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import { SuperadminImportMigrationConflictException, SuperadminImportMigrationInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import { readImportStageArtifactAsync, removeImportStageArtifactAsync, writeImportStageArtifactAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-artifact.helper.js';
import { executeImportCommitAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-commit.helper.js';
import { executeImportRollbackAsync, lookupExistingImportKeysAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-rollback.helper.js';
import { SuperadminImportMigrationReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-read.repository.js';
import {
  type AuditOutboxContext, type ImportBatchFilter, type ImportBatchRecord, type ImportBatchRow,
  type ImportOverviewMetrics, type ImportValidationIssueRecord, mapBatchRow, mapPgError, toNullableUuid, unwrapReturningRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store-helpers.js';
import type { ImportBranchOption } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-types/superadmin-import-migration.types.js';

export type { AuditOutboxContext, ImportBatchFilter, ImportBatchRecord, ImportOverviewMetrics, ImportValidationIssueRecord, PreflightValidationResultRecord } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store-helpers.js';

const BATCH_COLS = 'id, library_id, entity_type, row_count, status, requested_by, rolled_back_by, batch_number, original_file_name, file_size_bytes, duplicate_strategy, total_records, imported_records, failed_records, duplicate_records, rollback_snapshot_id, metadata, completed_at, created_at, updated_at';

@Injectable()
export class SuperadminImportMigrationStoreRepository {
  private readonly reader: SuperadminImportMigrationReadRepository;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() readRepository?: SuperadminImportMigrationReadRepository,
    @Optional() @Inject(CoreQuotaPolicyService) private readonly quotaPolicy?: CoreQuotaPolicyService,
  ) {
    this.reader = readRepository ?? new SuperadminImportMigrationReadRepository(dataSource);
  }

  private assertDataSource(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) throw new SuperadminImportMigrationInternalException('IMPORT.MIGRATION.DATASOURCE_UNAVAILABLE', 'Authoritative PostgreSQL DataSource is not initialized for import migration.');
    return this.dataSource;
  }

  private async runWithTransaction<T>(fn: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = this.assertDataSource();
    return typeof ds.transaction === 'function' ? ds.transaction(async (manager: EntityManager) => fn((sql, params) => manager.query(sql, params))) : fn((sql, params) => ds.query(sql, params));
  }

  private async recordAuditAndOutbox(query: (sql: string, params?: unknown[]) => Promise<unknown>, ctx: AuditOutboxContext): Promise<void> {
    const outboxId = randomUUID();
    const resourceUuid = toNullableUuid(ctx.resourceId);
    const rawLibUuid = toNullableUuid(ctx.libraryId);
    let safeLibUuid: string | null = null;
    if (rawLibUuid) {
      const libRows = (await query(`SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1`, [rawLibUuid])) as Array<{ id: string }>;
      safeLibUuid = libRows[0]?.id ?? null;
    }
    await query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
       VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', 'import_batch', $5::text, $6, NULL, NULL, $7, $8, $9::jsonb, $10::jsonb, NULL, NOW())`,
      [randomUUID(), toNullableUuid(ctx.actorId), ctx.actorRole, ctx.operation, ctx.resourceId, randomUUID(), ctx.detail ?? null, safeLibUuid, ctx.oldValue ? JSON.stringify(ctx.oldValue) : null, ctx.newValue ? JSON.stringify(ctx.newValue) : null],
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
  listBranchesAsync(libraryId?: string): Promise<readonly ImportBranchOption[]> { return this.reader.listBranchesAsync(libraryId); }
  libraryExistsAsync(libraryId: string): Promise<boolean> { return this.reader.libraryExistsAsync(libraryId); }
  branchBelongsToLibraryAsync(branchId: string, libraryId: string): Promise<{ exists: boolean; name: string | null }> { return this.reader.branchBelongsToLibraryAsync(branchId, libraryId); }
  lookupExistingKeysAsync(entityType: string, libraryId: string, branchId: string): Promise<{ dbKeys: Set<string>; memberRefMap: Map<string, string> }> {
    const ds = this.assertDataSource();
    return lookupExistingImportKeysAsync((sql, params) => ds.query(sql, params), entityType, libraryId, branchId);
  }

  async saveAsync(batch: {
    readonly id: string; readonly batchNumber: string; readonly libraryId: string; readonly branchId: string; readonly branchName: string | null;
    readonly entityType: string; readonly originalFileName: string; readonly fileSizeBytes: number; readonly duplicateStrategy: string;
    readonly rowCount: number; readonly validRows: number; readonly invalidRows: number; readonly duplicateRows: number;
    readonly status: string; readonly requestedBy?: string | null; readonly actorRole?: string;
    readonly issues?: readonly ImportValidationIssueRecord[]; readonly rows: readonly Record<string, unknown>[];
  }): Promise<ImportBatchRecord> {
    let artifactMeta: { artifactRef: string; sha256Checksum: string; sizeBytes: number };
    try {
      artifactMeta = await writeImportStageArtifactAsync({ batchId: batch.id, libraryId: batch.libraryId, branchId: batch.branchId, entityType: batch.entityType, duplicateStrategy: batch.duplicateStrategy, rows: batch.rows });
    } catch {
      throw new SuperadminImportMigrationInternalException('IMPORT.MIGRATION.STAGE_WRITE_FAILED', 'Failed to stage import rows on durable storage.');
    }
    try {
      const saved = await this.runWithTransaction(async (query) => {
        const rows = unwrapReturningRows<ImportBatchRow>(await query(
          `INSERT INTO public.superadmin_import_migration_batches (id, library_id, entity_type, row_count, status, requested_by, batch_number, original_file_name, file_size_bytes, duplicate_strategy, total_records, imported_records, failed_records, duplicate_records, metadata, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 0, $12, $13, $14::jsonb, NOW(), NOW()) RETURNING ${BATCH_COLS}`,
          [batch.id, batch.libraryId, batch.entityType, batch.rowCount, batch.status, batch.requestedBy ?? null, batch.batchNumber, batch.originalFileName, batch.fileSizeBytes, batch.duplicateStrategy, batch.rowCount, batch.invalidRows, batch.duplicateRows, JSON.stringify({ branchId: batch.branchId, branchName: batch.branchName, duplicateStrategy: batch.duplicateStrategy, fileSizeBytes: batch.fileSizeBytes, originalFileName: batch.originalFileName, artifactRef: artifactMeta.artifactRef, sha256Checksum: artifactMeta.sha256Checksum, stagedBytes: artifactMeta.sizeBytes, executionMode: 'LIVE_DB_TRANSACTION' })],
        ));
        const row = rows[0];
        if (!row) throw new SuperadminImportMigrationInternalException('IMPORT.MIGRATION.SAVE_FAILED', 'Import batch persistence returned no row.');
        for (const issue of batch.issues ?? []) {
          await query(
            `INSERT INTO public.superadmin_import_migration_errors (id, batch_id, row_number, field_name, error_code, error_message, severity, duplicate_identifier, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
            [randomUUID(), batch.id, issue.rowNumber, issue.field, issue.errorCode ?? (issue.severity === 'DUPLICATE' ? 'DUPLICATE_ROW' : 'VALIDATION_ERROR'), issue.message, issue.severity, issue.duplicateIdentifier ?? null],
          );
        }
        await this.recordAuditAndOutbox(query, { actorId: batch.requestedBy ?? '', actorRole: batch.actorRole ?? 'SUPERADMIN', operation: 'IMPORT_MIGRATION_PREFLIGHT_VALIDATED', resourceId: batch.id, libraryId: batch.libraryId, eventType: 'IMPORT.BATCH.VALIDATED', newValue: { batchNumber: batch.batchNumber, branchId: batch.branchId, entityType: batch.entityType, totalRows: batch.rowCount, validRows: batch.validRows, invalidRows: batch.invalidRows, duplicateRows: batch.duplicateRows }, detail: `Validated migration preflight ${batch.batchNumber} (${batch.originalFileName})` });
        return row;
      });
      return (await this.findByIdAsync(String(saved.id))) ?? mapBatchRow(saved);
    } catch (error) {
      await removeImportStageArtifactAsync(batch.id);
      mapPgError(error, 'IMPORT.MIGRATION.SAVE_FAILED', 'Failed to persist import batch to PostgreSQL.');
    }
  }

  async commitAsync(input: { readonly batchId: string; readonly actorId: string; readonly actorRole: string; readonly duplicateStrategy?: string; readonly takeRollbackSnapshot: boolean }): Promise<ImportBatchRecord | null> {
    const artifact = await readImportStageArtifactAsync(`platform/imports/${input.batchId}.json`).catch(() => null);
    if (!artifact) throw new SuperadminImportMigrationConflictException('IMPORT.MIGRATION.STAGE_ARTIFACT_MISSING', `Staged import artifact for batch ${input.batchId} is missing or unreadable.`);
    try {
      const snapshotId = input.takeRollbackSnapshot ? randomUUID() : null;
      const committedRow = await this.runWithTransaction(async (query) => {
        const locked = (await query(`SELECT ${BATCH_COLS} FROM public.superadmin_import_migration_batches WHERE id = $1::uuid AND status = 'VALIDATED' FOR UPDATE`, [input.batchId])) as ImportBatchRow[];
        const current = locked[0];
        if (!current) return null;
        const meta = (current.metadata && typeof current.metadata === 'object' ? current.metadata : {}) as Record<string, unknown>;
        const branchId = String(artifact.branchId ?? meta.branchId ?? '');
        if (!branchId) throw new SuperadminImportMigrationConflictException('IMPORT.MIGRATION.BRANCH_REQUIRED', 'Import batch is missing target branchId.');
        const strategy = input.duplicateStrategy ?? String(current.duplicate_strategy ?? 'SKIP');
        const execMeta = await executeImportCommitAsync(query, { entityType: String(current.entity_type), libraryId: String(current.library_id), branchId, duplicateStrategy: strategy, rows: artifact.rows, quotaPolicy: this.quotaPolicy });
        const importedTotal = execMeta.insertedCount + execMeta.overwrittenCount;
        const nextMeta = { ...meta, branchId, executionMode: 'LIVE_DB_TRANSACTION', insertedIds: execMeta.insertedIds, overwrittenRows: execMeta.overwrittenRows, insertedCount: execMeta.insertedCount, overwrittenCount: execMeta.overwrittenCount, skippedCount: execMeta.skippedCount };
        const updated = unwrapReturningRows<ImportBatchRow>(await query(`UPDATE public.superadmin_import_migration_batches SET status = 'COMPLETED', duplicate_strategy = $2, rollback_snapshot_id = $3, imported_records = $4, metadata = $5::jsonb, completed_at = NOW(), updated_at = NOW() WHERE id = $1::uuid AND status = 'VALIDATED' RETURNING ${BATCH_COLS}`, [input.batchId, strategy, snapshotId, importedTotal, JSON.stringify(nextMeta)]));
        const row = updated[0];
        if (!row) return null;
        await this.recordAuditAndOutbox(query, { actorId: input.actorId, actorRole: input.actorRole, operation: 'IMPORT_MIGRATION_COMMITTED', resourceId: String(row.id), libraryId: String(row.library_id), eventType: 'IMPORT.BATCH.COMMITTED', oldValue: { status: 'VALIDATED' }, newValue: { status: 'COMPLETED', branchId, insertedCount: execMeta.insertedCount, overwrittenCount: execMeta.overwrittenCount, skippedCount: execMeta.skippedCount, rollbackSnapshotId: snapshotId }, detail: `Committed import batch ${row.batch_number ?? row.id} (${importedTotal} rows written)` });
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
        const locked = (await query(`SELECT ${BATCH_COLS} FROM public.superadmin_import_migration_batches WHERE id = $1::uuid AND status IN ('VALIDATED', 'COMMITTED', 'COMPLETED') FOR UPDATE`, [batchId])) as ImportBatchRow[];
        const current = locked[0];
        if (!current) return null;
        const meta = (current.metadata && typeof current.metadata === 'object' ? current.metadata : {}) as Record<string, unknown>;
        const revertedCount = current.status === 'VALIDATED' ? 0 : await executeImportRollbackAsync(query, String(current.entity_type), String(current.library_id), meta);
        const rows = unwrapReturningRows<ImportBatchRow>(await query(`UPDATE public.superadmin_import_migration_batches SET status = 'ROLLED_BACK', rolled_back_by = $2, updated_at = NOW() WHERE id = $1::uuid AND status IN ('VALIDATED', 'COMMITTED', 'COMPLETED') RETURNING ${BATCH_COLS}`, [batchId, actorId]));
        const row = rows[0];
        if (!row) return null;
        await this.recordAuditAndOutbox(query, { actorId, actorRole, operation: 'IMPORT_MIGRATION_ROLLED_BACK', resourceId: String(row.id), libraryId: String(row.library_id), eventType: 'IMPORT.BATCH.ROLLED_BACK', oldValue: { status: previousStatus }, newValue: { status: 'ROLLED_BACK', rolledBackBy: actorId, revertedCount }, detail: `Rolled back import batch ${row.batch_number ?? row.id} (${revertedCount} rows reverted)` });
        return row;
      });
      if (rolledBackRow) await removeImportStageArtifactAsync(batchId);
      return rolledBackRow ? ((await this.findByIdAsync(String(rolledBackRow.id))) ?? mapBatchRow(rolledBackRow)) : null;
    } catch (error) {
      mapPgError(error, 'IMPORT.MIGRATION.ROLLBACK_FAILED', 'Failed to roll back import batch in PostgreSQL.');
    }
  }
}
