// RESPONSIBILITY: PostgreSQL persistence repository for superadmin-backup-operations (no in-memory array fallback, no runtime DDL).
// FLOW: SuperadminBackupOperationsService -> SuperadminBackupOperationsStoreRepository -> PostgreSQL (public.superadmin_backup_operations_records)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import type {
  SuperadminBackupScope,
  SuperadminBackupStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';
import { SuperadminBackupOperationsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-exceptions/superadmin-backup-operations-exceptions.js';

export interface BackupOperationRecord {
  readonly id: string;
  readonly kind?: 'EXECUTION' | 'SCHEDULE';
  readonly name?: string;
  readonly frequency?: string;
  readonly cronExpression?: string;
  readonly enabled?: boolean;
  readonly isActive?: boolean;
  readonly scope: string;
  readonly storageTarget?: string;
  readonly retentionDays?: number;
  readonly encryptionStandard?: string;
  readonly libraryId?: string;
  readonly snapshotLabel?: string;
  readonly dualCloudSync?: boolean;
  readonly includeAuditLogs?: boolean;
  readonly reason?: string;
  readonly lastRunTimestamp?: string;
  readonly lastRunStatus?: string;
  readonly nextRunTimestamp?: string;
  readonly status: string;
  readonly createdAt: string;
  readonly updatedAt?: string;
}

export interface BackupOperationAuditContext {
  readonly actorId: string;
  readonly operation: string;
  readonly detail: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeUuidOrNull(value?: string | null): string | null {
  return value && UUID_REGEX.test(value.trim()) ? value.trim() : null;
}

type QueryRunnerExecutor = {
  query: (sql: string, params?: unknown[]) => Promise<unknown[]>;
};

export interface BackupOperationListFilter {
  kind?: 'EXECUTION' | 'SCHEDULE';
  scope?: SuperadminBackupScope;
  status?: SuperadminBackupStatus;
  libraryId?: string;
}

const BACKUP_OP_SELECT_COLUMNS =
  'id, kind, name, frequency, cron_expression, enabled, is_active, scope, storage_target, retention_days, encryption_standard, library_id, snapshot_label, dual_cloud_sync, include_audit_logs, reason, last_run_timestamp, last_run_status, next_run_timestamp, status, created_at, updated_at';

interface BackupOperationRow {
  readonly id: string;
  readonly kind: BackupOperationRecord['kind'] | null;
  readonly name: string | null;
  readonly frequency: string | null;
  readonly cron_expression: string | null;
  readonly enabled: boolean | null;
  readonly is_active: boolean | null;
  readonly scope: string;
  readonly storage_target: string | null;
  readonly retention_days: number | null;
  readonly encryption_standard: string | null;
  readonly library_id: string | null;
  readonly snapshot_label: string | null;
  readonly dual_cloud_sync: boolean | null;
  readonly include_audit_logs: boolean | null;
  readonly reason: string | null;
  readonly last_run_timestamp: string | null;
  readonly last_run_status: string | null;
  readonly next_run_timestamp: string | null;
  readonly status: string;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

function mapBackupOpRow(row: BackupOperationRow): BackupOperationRecord {
  return {
    id: row.id,
    ...(row.kind != null ? { kind: row.kind } : {}),
    ...(row.name != null ? { name: row.name } : {}),
    ...(row.frequency != null ? { frequency: row.frequency } : {}),
    ...(row.cron_expression != null ? { cronExpression: row.cron_expression } : {}),
    ...(row.enabled != null ? { enabled: Boolean(row.enabled) } : {}),
    ...(row.is_active != null ? { isActive: Boolean(row.is_active) } : {}),
    scope: row.scope,
    ...(row.storage_target != null ? { storageTarget: row.storage_target } : {}),
    ...(row.retention_days != null ? { retentionDays: Number(row.retention_days) } : {}),
    ...(row.encryption_standard != null ? { encryptionStandard: row.encryption_standard } : {}),
    ...(row.library_id != null ? { libraryId: row.library_id } : {}),
    ...(row.snapshot_label != null ? { snapshotLabel: row.snapshot_label } : {}),
    ...(row.dual_cloud_sync != null ? { dualCloudSync: Boolean(row.dual_cloud_sync) } : {}),
    ...(row.include_audit_logs != null ? { includeAuditLogs: Boolean(row.include_audit_logs) } : {}),
    ...(row.reason != null ? { reason: row.reason } : {}),
    ...(row.last_run_timestamp != null ? { lastRunTimestamp: row.last_run_timestamp } : {}),
    ...(row.last_run_status != null ? { lastRunStatus: row.last_run_status } : {}),
    ...(row.next_run_timestamp != null ? { nextRunTimestamp: row.next_run_timestamp } : {}),
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

/**
 * Authoritative PostgreSQL repository for backup operation and schedule metadata records.
 */
@Injectable()
export class SuperadminBackupOperationsStoreRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminBackupOperationsInternalException(
        'PostgreSQL DataSource is not initialized for backup operations',
      );
    }
    return this.dataSource;
  }

  /**
   * Lists non-deleted backup operations or schedules matching optional filters.
   */
  async listAsync(filter?: BackupOperationListFilter): Promise<BackupOperationRecord[]> {
    const ds = this.assertReady();
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: string[] = [];

    if (filter?.kind) {
      params.push(filter.kind);
      conditions.push(`kind = $${params.length}`);
    }
    if (filter?.scope) {
      params.push(filter.scope);
      conditions.push(`scope = $${params.length}`);
    }
    if (filter?.status) {
      params.push(filter.status);
      conditions.push(`status = $${params.length}`);
    }
    if (filter?.libraryId) {
      params.push(filter.libraryId);
      conditions.push(`library_id = $${params.length}`);
    }

    try {
      const rows = (await ds.query(
        `SELECT ${BACKUP_OP_SELECT_COLUMNS} FROM public.superadmin_backup_operations_records WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC`,
        params,
      )) as BackupOperationRow[];
      return rows.map((r) => mapBackupOpRow(r));
    } catch (error: unknown) {
      if (error instanceof SuperadminBackupOperationsInternalException) throw error;
      throw new SuperadminBackupOperationsInternalException('Failed to query backup operations from PostgreSQL');
    }
  }

  /**
   * Finds a single non-deleted backup operation or schedule record by ID.
   */
  async findByIdAsync(id: string): Promise<BackupOperationRecord | undefined> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${BACKUP_OP_SELECT_COLUMNS} FROM public.superadmin_backup_operations_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as BackupOperationRow[];
      return rows[0] ? mapBackupOpRow(rows[0]) : undefined;
    } catch (error: unknown) {
      if (error instanceof SuperadminBackupOperationsInternalException) throw error;
      throw new SuperadminBackupOperationsInternalException('Failed to fetch backup operation record from PostgreSQL');
    }
  }

  private async runWithTransaction<T>(ds: DataSource, work: (executor: QueryRunnerExecutor) => Promise<T>): Promise<T> {
    if (typeof ds.transaction === 'function') {
      return ds.transaction(async (manager) => work(manager as unknown as QueryRunnerExecutor));
    }
    return work(ds as unknown as QueryRunnerExecutor);
  }

  /**
   * Inserts or updates a backup operation or schedule record in PostgreSQL, along with audit_logs and outbox_events.
   */
  async saveAsync(
    entry: BackupOperationRecord,
    audit?: BackupOperationAuditContext,
  ): Promise<BackupOperationRecord> {
    const ds = this.assertReady();
    try {
      return await this.runWithTransaction(ds, async (executor) => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_backup_operations_records (
             id, kind, name, frequency, cron_expression, enabled, is_active, scope,
             storage_target, retention_days, encryption_standard, library_id, snapshot_label,
             dual_cloud_sync, include_audit_logs, reason, last_run_timestamp,
             last_run_status, next_run_timestamp, status, created_at, updated_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6, $7, $8,
             $9, $10, $11, $12, $13,
             $14, $15, $16, $17,
             $18, $19, $20, $21::timestamptz, NOW()
           )
           ON CONFLICT (id) DO UPDATE SET
             kind = EXCLUDED.kind,
             name = EXCLUDED.name,
             frequency = EXCLUDED.frequency,
             cron_expression = EXCLUDED.cron_expression,
             enabled = EXCLUDED.enabled,
             is_active = EXCLUDED.is_active,
             scope = EXCLUDED.scope,
             storage_target = EXCLUDED.storage_target,
             retention_days = EXCLUDED.retention_days,
             encryption_standard = EXCLUDED.encryption_standard,
             library_id = EXCLUDED.library_id,
             snapshot_label = EXCLUDED.snapshot_label,
             dual_cloud_sync = EXCLUDED.dual_cloud_sync,
             include_audit_logs = EXCLUDED.include_audit_logs,
             reason = EXCLUDED.reason,
             last_run_timestamp = EXCLUDED.last_run_timestamp,
             last_run_status = EXCLUDED.last_run_status,
             next_run_timestamp = EXCLUDED.next_run_timestamp,
             status = EXCLUDED.status,
             deleted_at = NULL,
             updated_at = NOW()
           RETURNING ${BACKUP_OP_SELECT_COLUMNS}`,
          [
            entry.id,
            entry.kind ?? null,
            entry.name ?? null,
            entry.frequency ?? null,
            entry.cronExpression ?? null,
            entry.enabled ?? null,
            entry.isActive ?? null,
            entry.scope,
            entry.storageTarget ?? null,
            entry.retentionDays ?? null,
            entry.encryptionStandard ?? null,
            entry.libraryId ?? null,
            entry.snapshotLabel ?? null,
            entry.dualCloudSync ?? null,
            entry.includeAuditLogs ?? null,
            entry.reason ?? null,
            entry.lastRunTimestamp ?? null,
            entry.lastRunStatus ?? null,
            entry.nextRunTimestamp ?? null,
            entry.status,
            entry.createdAt,
          ],
        )) as BackupOperationRow[];

        if (audit) {
          const actorUuid = normalizeUuidOrNull(audit.actorId);
          const resourceUuid = normalizeUuidOrNull(entry.id);
          await executor.query(
            `INSERT INTO public.audit_logs (
               id, actor_id, actor_role, operation, occurred_at, outcome,
               resource_type, resource_id, reason, detail, created_at
             ) VALUES ($1::uuid, $2::uuid, 'SUPERADMIN', $3, NOW(), 'SUCCESS', $4, $5::uuid, $6, $7, NOW())`,
            [
              randomUUID(),
              actorUuid,
              audit.operation,
              entry.kind === 'SCHEDULE' ? 'BACKUP_SCHEDULE' : 'BACKUP_OPERATION',
              resourceUuid,
              audit.detail,
              JSON.stringify(entry),
            ],
          );
          await executor.query(
            `INSERT INTO public.outbox_events (
               id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
             ) VALUES ($1::uuid, $2::uuid, $3, $4, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
            [
              randomUUID(),
              randomUUID(),
              audit.operation,
              resourceUuid ?? randomUUID(),
              JSON.stringify(entry),
            ],
          );
        }
        return rows[0] ? mapBackupOpRow(rows[0]) : entry;
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminBackupOperationsInternalException) throw error;
      throw new SuperadminBackupOperationsInternalException('Failed to persist backup operation record in PostgreSQL');
    }
  }
}
