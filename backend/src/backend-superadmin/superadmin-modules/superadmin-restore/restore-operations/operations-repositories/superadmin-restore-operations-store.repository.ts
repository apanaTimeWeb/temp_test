// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin-restore-operations (Rule 7).
// FLOW: SuperadminRestoreOperationsService -> SuperadminRestoreOperationsStoreRepository -> PostgreSQL (superadmin_restore_operations_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminRestoreOperationsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';

export type RestoreOperationType = 'RESTORE' | 'SANDBOX_DRILL';

export interface RestoreJobRecord {
  readonly id: string;
  readonly snapshotId: string;
  readonly targetLibraryId: string | null;
  readonly operationType: RestoreOperationType;
  readonly status: string;
  readonly reason: string;
  readonly actorId: string;
  readonly checksumVerified: boolean;
  readonly createdAt: string;
}

interface RestoreOperationRow {
  readonly id: string;
  readonly snapshot_id: string;
  readonly target_library_id: string | null;
  readonly operation_type: RestoreOperationType;
  readonly status: string;
  readonly reason: string;
  readonly actor_id: string;
  readonly checksum_verified: boolean;
  readonly created_at: Date | string;
}

/**
 * superadmin-restore-operations-store.repository implementation.
 */
@Injectable()
export class SuperadminRestoreOperationsStoreRepository {
  private jobs: RestoreJobRecord[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminRestoreOperationsInternalException(
      'RESTORE.OPERATIONS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for restore operations.',
    );
  }

  /**
   * @description Seeds restore job records strictly for offline unit test harnesses.
   */
  seed(items: readonly RestoreJobRecord[]): void {
    this.jobs = [...items];
    this.seeded = true;
  }

  private mapRow(row: RestoreOperationRow): RestoreJobRecord {
    return {
      id: row.id,
      snapshotId: row.snapshot_id,
      targetLibraryId: row.target_library_id,
      operationType: row.operation_type,
      status: row.status,
      reason: row.reason,
      actorId: row.actor_id,
      checksumVerified: Boolean(row.checksum_verified),
      createdAt:
        row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    };
  }

  /**
   * @description Lists restore operations from PostgreSQL ordered by creation timestamp descending.
   */
  async listAsync(operationType?: RestoreOperationType): Promise<readonly RestoreJobRecord[]> {
    const ds = this.assertReadableSource();

    if (ds) {
      try {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];
        if (operationType) {
          params.push(operationType);
          conditions.push(`operation_type = $${params.length}`);
        }
        const rows = (await ds.query(
          `SELECT id, snapshot_id::text AS snapshot_id, target_library_id::text AS target_library_id,
                  operation_type, status, reason, actor_id, checksum_verified, created_at
           FROM public.superadmin_restore_operations_records
           WHERE ${conditions.join(' AND ')}
           ORDER BY created_at DESC
           LIMIT 200`,
          params,
        )) as RestoreOperationRow[];
        return rows.map((row) => this.mapRow(row));
      } catch (err) {
        if (err instanceof SuperadminRestoreOperationsInternalException) throw err;
        throw new SuperadminRestoreOperationsInternalException(
          'RESTORE.OPERATIONS.QUERY_FAILED',
          'Failed to list restore operations from PostgreSQL.',
        );
      }
    }

    return operationType
      ? this.jobs.filter((job) => job.operationType === operationType)
      : [...this.jobs];
  }

  /**
   * @description Persists a restore operation record in PostgreSQL.
   */
  async saveAsync(job: RestoreJobRecord): Promise<RestoreJobRecord> {
    const ds = this.assertReadableSource();

    if (ds) {
      try {
        await ds.query(
          `INSERT INTO public.superadmin_restore_operations_records
             (id, snapshot_id, target_library_id, operation_type, status, reason, actor_id, checksum_verified, created_at)
           VALUES ($1, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9::timestamptz)`,
          [
            job.id,
            job.snapshotId,
            job.targetLibraryId,
            job.operationType,
            job.status,
            job.reason,
            job.actorId,
            job.checksumVerified,
            job.createdAt,
          ],
        );
        return job;
      } catch (err) {
        if (err instanceof SuperadminRestoreOperationsInternalException) throw err;
        throw new SuperadminRestoreOperationsInternalException(
          'RESTORE.OPERATIONS.PERSIST_FAILED',
          'Failed to persist restore operation record in PostgreSQL.',
        );
      }
    }

    this.jobs.unshift(job);
    return job;
  }

  /**
   * @description Marks checksum_verified = true for a persisted restore snapshot record if present.
   */
  async markChecksumVerifiedAsync(snapshotId: string): Promise<RestoreJobRecord | null> {
    const ds = this.assertReadableSource();

    if (ds) {
      try {
        const rows = (await ds.query(
          `UPDATE public.superadmin_restore_operations_records
           SET checksum_verified = true
           WHERE snapshot_id = $1::uuid AND deleted_at IS NULL
           RETURNING id, snapshot_id::text AS snapshot_id, target_library_id::text AS target_library_id,
                     operation_type, status, reason, actor_id, checksum_verified, created_at`,
          [snapshotId],
        )) as RestoreOperationRow[];
        return rows[0] ? this.mapRow(rows[0]) : null;
      } catch (err) {
        if (err instanceof SuperadminRestoreOperationsInternalException) throw err;
        throw new SuperadminRestoreOperationsInternalException(
          'RESTORE.OPERATIONS.CHECKSUM_FAILED',
          'Failed to verify snapshot checksum state in PostgreSQL.',
        );
      }
    }

    const idx = this.jobs.findIndex((job) => job.snapshotId === snapshotId);
    if (idx === -1) return null;
    const updated: RestoreJobRecord = { ...this.jobs[idx], checksumVerified: true };
    this.jobs[idx] = updated;
    return updated;
  }
}
