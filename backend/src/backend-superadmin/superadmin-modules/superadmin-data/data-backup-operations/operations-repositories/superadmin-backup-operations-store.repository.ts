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
      conditions.push(`payload->>'kind' = $${params.length}`);
    }
    if (filter?.scope) {
      params.push(filter.scope);
      conditions.push(`payload->>'scope' = $${params.length}`);
    }
    if (filter?.status) {
      params.push(filter.status);
      conditions.push(`payload->>'status' = $${params.length}`);
    }
    if (filter?.libraryId) {
      params.push(filter.libraryId);
      conditions.push(`payload->>'libraryId' = $${params.length}`);
    }

    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_backup_operations_records WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC`,
        params,
      )) as Array<{ payload: BackupOperationRecord }>;
      return rows.map((r) => r.payload);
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
        `SELECT payload FROM public.superadmin_backup_operations_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: BackupOperationRecord }>;
      return rows[0]?.payload;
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
          `INSERT INTO public.superadmin_backup_operations_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
           RETURNING payload`,
          [entry.id, JSON.stringify(entry)],
        )) as Array<{ payload?: BackupOperationRecord }>;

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
              entry.id,
              JSON.stringify(entry),
            ],
          );
        }
        return rows[0]?.payload ?? entry;
      });
    } catch (error: unknown) {
      if (error instanceof SuperadminBackupOperationsInternalException) throw error;
      throw new SuperadminBackupOperationsInternalException('Failed to persist backup operation record in PostgreSQL');
    }
  }
}
