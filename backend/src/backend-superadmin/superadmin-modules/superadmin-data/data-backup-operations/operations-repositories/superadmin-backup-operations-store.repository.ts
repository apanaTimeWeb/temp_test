// RESPONSIBILITY: PostgreSQL persistence repository for superadmin-backup-operations (no in-memory array fallback, no runtime DDL).
// FLOW: SuperadminBackupOperationsService -> SuperadminBackupOperationsStoreRepository -> PostgreSQL (public.superadmin_backup_operations_records)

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
  readonly cronExpression?: string;
  readonly enabled?: boolean;
  readonly scope: string;
  readonly libraryId?: string;
  readonly status: string;
  readonly createdAt: string;
  readonly updatedAt?: string;
}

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

  /**
   * Inserts or updates a backup operation or schedule record in PostgreSQL.
   */
  async saveAsync(entry: BackupOperationRecord): Promise<BackupOperationRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_backup_operations_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [entry.id, JSON.stringify(entry)],
      )) as Array<{ payload?: BackupOperationRecord }>;
      return rows[0]?.payload ?? entry;
    } catch (error: unknown) {
      if (error instanceof SuperadminBackupOperationsInternalException) throw error;
      throw new SuperadminBackupOperationsInternalException('Failed to persist backup operation record in PostgreSQL');
    }
  }
}
