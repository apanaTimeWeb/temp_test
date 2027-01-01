// RESPONSIBILITY: PostgreSQL persistence repository for backup-operations (no in-memory fallback, no soft-delete resurrection, transactional audit + outbox).
// FLOW: SuperadminBackupOperationsService -> SuperadminBackupOperationsStoreRepository -> PostgreSQL (public.superadmin_backup_operations_records)

import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminBackupOperationsConflictException, SuperadminBackupOperationsInternalException,
  SuperadminBackupOperationsNotFoundException, SuperadminBackupOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-exceptions/superadmin-backup-operations-exceptions.js';
import { executeLocalPgDumpAsync, resolveSafeBackupPath } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-engine.helper.js';
import {
  BACKUP_OP_SELECT_COLUMNS, type BackupOperationAuditContext, type BackupOperationListFilter,
  type BackupOperationRecord, type BackupOperationRow, type QueryRunnerExecutor,
  getPgErrorCode, mapBackupOpRow, normalizeUuidOrNull, unwrapReturningRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store-helpers.js';
import { type BackupLibraryOption, listBackupLibrariesAsync, softDeleteScheduleAsync } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-schedule-queries.helper.js';

export type { BackupLibraryOption, BackupOperationAuditContext, BackupOperationListFilter, BackupOperationRecord };

const UPSERT_BACKUP_OP_SQL = `INSERT INTO public.superadmin_backup_operations_records (
  id, kind, name, frequency, cron_expression, enabled, is_active, scope,
  storage_target, retention_days, encryption_standard, library_id, snapshot_label,
  dual_cloud_sync, include_audit_logs, reason, snapshot_number, verification_status,
  size_bytes, sha256_checksum, storage_location, total_records, duration_seconds,
  encryption_mode, database_version, last_run_timestamp,
  last_run_status, next_run_timestamp, status, created_at, updated_at
) VALUES (
  $1, $2, $3, $4, $5, $6, $7, $8,
  $9, $10, $11, $12, $13,
  $14, $15, $16, $17, $18,
  $19, $20, $21, $22, $23,
  $24, $25, $26,
  $27, $28, $29, $30::timestamptz, NOW()
) ON CONFLICT (id) DO UPDATE SET
  kind = EXCLUDED.kind, name = EXCLUDED.name, frequency = EXCLUDED.frequency,
  cron_expression = EXCLUDED.cron_expression, enabled = EXCLUDED.enabled, is_active = EXCLUDED.is_active,
  scope = EXCLUDED.scope, storage_target = EXCLUDED.storage_target, retention_days = EXCLUDED.retention_days,
  encryption_standard = EXCLUDED.encryption_standard, library_id = EXCLUDED.library_id,
  snapshot_label = EXCLUDED.snapshot_label, dual_cloud_sync = EXCLUDED.dual_cloud_sync,
  include_audit_logs = EXCLUDED.include_audit_logs, reason = EXCLUDED.reason,
  snapshot_number = EXCLUDED.snapshot_number, verification_status = EXCLUDED.verification_status,
  size_bytes = EXCLUDED.size_bytes, sha256_checksum = EXCLUDED.sha256_checksum,
  storage_location = EXCLUDED.storage_location, total_records = EXCLUDED.total_records,
  duration_seconds = EXCLUDED.duration_seconds, encryption_mode = EXCLUDED.encryption_mode,
  database_version = EXCLUDED.database_version, last_run_timestamp = EXCLUDED.last_run_timestamp,
  last_run_status = EXCLUDED.last_run_status, next_run_timestamp = EXCLUDED.next_run_timestamp,
  status = EXCLUDED.status, updated_at = NOW()
WHERE public.superadmin_backup_operations_records.deleted_at IS NULL
RETURNING ${BACKUP_OP_SELECT_COLUMNS}`;

/** Authoritative PostgreSQL repository for backup operation and schedule metadata records. */
@Injectable()
export class SuperadminBackupOperationsStoreRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminBackupOperationsInternalException('PostgreSQL DataSource is not initialized for backup operations');
    }
    return this.dataSource;
  }

  private rethrowPersistenceError(error: unknown, fallback: string): never {
    if (
      error instanceof SuperadminBackupOperationsInternalException ||
      error instanceof SuperadminBackupOperationsNotFoundException ||
      error instanceof SuperadminBackupOperationsConflictException ||
      error instanceof SuperadminBackupOperationsValidationException
    ) throw error;
    const code = getPgErrorCode(error);
    if (code === '23505') throw new SuperadminBackupOperationsConflictException();
    if (code === '22P02') throw new SuperadminBackupOperationsValidationException('Invalid identifier syntax');
    throw new SuperadminBackupOperationsInternalException(fallback);
  }

  /** Lists non-deleted backup operations or schedules matching optional filters. */
  async listAsync(filter?: BackupOperationListFilter): Promise<BackupOperationRecord[]> {
    const ds = this.assertReady(), conditions: string[] = ['deleted_at IS NULL'], params: string[] = [];
    if (filter?.kind) { params.push(filter.kind); conditions.push(`kind = $${params.length}`); }
    if (filter?.scope) { params.push(filter.scope); conditions.push(`scope = $${params.length}`); }
    if (filter?.status) { params.push(filter.status); conditions.push(`status = $${params.length}`); }
    if (filter?.libraryId) { params.push(filter.libraryId); conditions.push(`library_id = $${params.length}`); }
    try {
      const rows = (await ds.query(`SELECT ${BACKUP_OP_SELECT_COLUMNS} FROM public.superadmin_backup_operations_records WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC, id DESC LIMIT 200`, params)) as BackupOperationRow[];
      return rows.map((r) => mapBackupOpRow(r));
    } catch (error: unknown) { this.rethrowPersistenceError(error, 'Failed to query backup operations from PostgreSQL'); }
  }

  /** Finds a single non-deleted backup operation or schedule record by ID. */
  async findByIdAsync(id: string): Promise<BackupOperationRecord | undefined> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(`SELECT ${BACKUP_OP_SELECT_COLUMNS} FROM public.superadmin_backup_operations_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`, [id])) as BackupOperationRow[];
      return rows[0] ? mapBackupOpRow(rows[0]) : undefined;
    } catch (error: unknown) { this.rethrowPersistenceError(error, 'Failed to fetch backup operation record from PostgreSQL'); }
  }

  private async runWithTransaction<T>(ds: DataSource, work: (executor: QueryRunnerExecutor) => Promise<T>): Promise<T> {
    if (typeof ds.transaction === 'function') return ds.transaction(async (m) => work(m as unknown as QueryRunnerExecutor));
    return work(ds as unknown as QueryRunnerExecutor);
  }

  /** Executes a real local pg_dump backup artifact and returns checksum + size proof. */
  async runLocalBackupAsync(backupId: string, options?: { scope?: string; libraryId?: string | null }) {
    const ds = this.assertReady();
    const versionRows = (await ds.query(`SELECT current_setting('server_version') AS pg_version`)) as Array<{ pg_version?: string }>;
    const artifact = await executeLocalPgDumpAsync(backupId, options);
    return { ...artifact, databaseVersion: String(versionRows[0]?.pg_version ?? 'unknown') };
  }

  /** Reads a completed verified backup dump buffer from local disk (strict UUID path guard). */
  async readVerifiedBackupFileAsync(backupId: string): Promise<{ buffer: Buffer; fileName: string; sha256Checksum: string | null }> {
    const row = await this.findByIdAsync(backupId);
    if (!row || row.kind === 'SCHEDULE' || row.status !== 'COMPLETED' || !row.storageLocation) {
      throw new SuperadminBackupOperationsNotFoundException(backupId);
    }
    try {
      const fullPath = resolveSafeBackupPath(row.storageLocation);
      const buffer = await readFile(fullPath);
      const extMatch = /\.(dump\.enc|jsonl\.enc|dump|jsonl)$/i.exec(row.storageLocation);
      const ext = extMatch?.[1]?.toLowerCase() ?? 'dump';
      return { buffer, fileName: `${row.snapshotNumber ?? `SNP-${backupId.slice(0, 8).toUpperCase()}`}.${ext}`, sha256Checksum: row.sha256Checksum ?? null };
    } catch {
      throw new SuperadminBackupOperationsNotFoundException(backupId);
    }
  }

  /** Inserts or updates a backup record without resurrecting soft-deleted rows, with audit_logs + outbox_events. */
  async saveAsync(entry: BackupOperationRecord, audit?: BackupOperationAuditContext): Promise<BackupOperationRecord> {
    const ds = this.assertReady();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rawRows = await executor.query(UPSERT_BACKUP_OP_SQL, [
          entry.id, entry.kind ?? null, entry.name ?? null, entry.frequency ?? null, entry.cronExpression ?? null,
          entry.enabled ?? null, entry.isActive ?? null, entry.scope, entry.storageTarget ?? null,
          entry.retentionDays ?? null, entry.encryptionStandard ?? null, entry.libraryId ?? null,
          entry.snapshotLabel ?? null, entry.dualCloudSync ?? null, entry.includeAuditLogs ?? null,
          entry.reason ?? null, entry.snapshotNumber ?? null, entry.verificationStatus ?? null,
          entry.sizeBytes ?? null, entry.sha256Checksum ?? null, entry.storageLocation ?? null,
          entry.totalRecords ?? null, entry.durationSeconds ?? null, entry.encryptionMode ?? null,
          entry.databaseVersion ?? null, entry.lastRunTimestamp ?? null, entry.lastRunStatus ?? null,
          entry.nextRunTimestamp ?? null, entry.status, entry.createdAt,
        ]);
        const rows = unwrapReturningRows<BackupOperationRow>(rawRows);
        if (!rows[0]) throw new SuperadminBackupOperationsNotFoundException(entry.id);
        if (audit) {
          const actorUuid = normalizeUuidOrNull(audit.actorId);
          const resourceUuid = normalizeUuidOrNull(entry.id);
          await executor.query(
            `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, reason, detail, created_at)
             VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', $3, NOW(), $4, $5, $6::text, $7, $8, NOW())`,
            [randomUUID(), actorUuid, audit.operation, entry.status === 'FAILED' ? 'FAILURE' : 'SUCCESS', entry.kind === 'SCHEDULE' ? 'BACKUP_SCHEDULE' : 'BACKUP_OPERATION', entry.id, audit.detail, JSON.stringify(entry)],
          );
          await executor.query(
            `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
             VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
            [
              randomUUID(),
              randomUUID(),
              entry.kind === 'SCHEDULE'
                ? audit.operation
                : entry.status === 'COMPLETED'
                  ? 'BACKUP.OPERATION.COMPLETED'
                  : entry.status === 'FAILED'
                    ? 'BACKUP.OPERATION.FAILED'
                    : 'BACKUP.OPERATION.QUEUED',
              resourceUuid ?? randomUUID(),
              JSON.stringify(entry),
            ],
          );
        }
        return mapBackupOpRow(rows[0]);
      });
    } catch (error: unknown) {
      this.rethrowPersistenceError(error, 'Failed to persist backup operation record in PostgreSQL');
    }
  }

  /** Lists active libraries for TENANT_SNAPSHOT selection. */
  async listLibrariesAsync(): Promise<BackupLibraryOption[]> {
    try { return await listBackupLibrariesAsync(this.assertReady()); } catch (error: unknown) { this.rethrowPersistenceError(error, 'Failed to query libraries for backup scope'); }
  }

  /** Soft-deletes a schedule atomically with audit_logs + outbox_events. */
  async deleteScheduleAsync(scheduleId: string, actorId: string): Promise<{ id: string; deleted: true; deletedAt: string }> {
    try { return await softDeleteScheduleAsync(this.assertReady(), scheduleId, actorId); } catch (error: unknown) { this.rethrowPersistenceError(error, 'Failed to delete backup schedule'); }
  }
}
