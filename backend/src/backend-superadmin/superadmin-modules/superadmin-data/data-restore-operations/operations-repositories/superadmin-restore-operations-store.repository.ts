// RESPONSIBILITY: Fail-closed PostgreSQL write repository for data-restore-operations (delegates reads to ReadRepository; owns transactional audit/outbox writes).
// FLOW: SuperadminRestoreOperationsService -> SuperadminRestoreOperationsStoreRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';

import {
  SuperadminRestoreOperationsConflictException,
  SuperadminRestoreOperationsInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import {
  type DumpArchiveVerificationResult,
  verifySnapshotDumpAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-engine.helper.js';
import {
  mapPgError,
  toNullableUuid,
  unwrapReturningRows,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-helpers.js';
import { SuperadminRestoreOperationsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-read.repository.js';
import type {
  BackupSnapshotViewRecord,
  RestoreDrillViewRecord,
  RestoreJobRecord,
  RestoreOperationRow,
  RestoreOperationsOverviewDto,
  RestoreOperationType,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-types/superadmin-restore-operations.types.js';

export type {
  BackupSnapshotViewRecord,
  RestoreDrillViewRecord,
  RestoreJobRecord,
  RestoreOperationsOverviewDto,
  RestoreOperationType,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-types/superadmin-restore-operations.types.js';

@Injectable()
export class SuperadminRestoreOperationsStoreRepository {
  private readonly reader: SuperadminRestoreOperationsReadRepository;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() readRepository?: SuperadminRestoreOperationsReadRepository,
  ) {
    this.reader = readRepository ?? new SuperadminRestoreOperationsReadRepository(dataSource);
  }

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminRestoreOperationsInternalException('RESTORE.OPERATIONS.DATASOURCE_UNAVAILABLE', 'Authoritative PostgreSQL DataSource is not initialized for restore operations.');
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
    input: {
      readonly actorId: string; readonly actorRole: string; readonly operation: string;
      readonly resourceType: string; readonly resourceId: string; readonly libraryId?: string | null;
      readonly eventType: string; readonly detail: string; readonly newValue: Record<string, unknown>;
    },
  ): Promise<void> {
    const outboxId = randomUUID();
    const rawLibUuid = toNullableUuid(input.libraryId);
    let safeLibUuid: string | null = null;
    if (rawLibUuid) {
      const libRows = (await query(`SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1`, [rawLibUuid])) as Array<{ id: string }>;
      safeLibUuid = libRows[0]?.id ?? null;
    }
    await query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
       VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', $5, $6::text, $7, NULL, NULL, $8, $9, NULL, $10::jsonb, NULL, NOW())`,
      [randomUUID(), toNullableUuid(input.actorId), input.actorRole, input.operation, input.resourceType, input.resourceId, randomUUID(), input.detail, safeLibUuid, JSON.stringify(input.newValue)],
    );
    await query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, 1, NOW(), NULL, 0, 'PENDING')`,
      [outboxId, randomUUID(), input.eventType, toNullableUuid(input.resourceId) ?? outboxId, JSON.stringify({ resourceId: input.resourceId, libraryId: input.libraryId ?? null, actorId: input.actorId, ...input.newValue })],
    );
  }

  listAsync(operationType?: RestoreOperationType): Promise<readonly RestoreJobRecord[]> { return this.reader.listAsync(operationType); }
  getOverviewAsync(): Promise<RestoreOperationsOverviewDto> { return this.reader.getOverviewAsync(); }
  listSnapshotsAsync(filters?: { scope?: string; tenantId?: string; search?: string }): Promise<BackupSnapshotViewRecord[]> { return this.reader.listSnapshotsAsync(filters); }
  listDrillsAsync(): Promise<RestoreDrillViewRecord[]> { return this.reader.listDrillsAsync(); }
  libraryExistsAsync(libraryId: string): Promise<boolean> { return this.reader.libraryExistsAsync(libraryId); }
  findSnapshotArtifactAsync(snapshotId: string) { return this.reader.findSnapshotArtifactAsync(snapshotId); }

  async verifyDumpFileAsync(storageLocation: string, expectedSha256: string | null): Promise<DumpArchiveVerificationResult> {
    return verifySnapshotDumpAsync(storageLocation, expectedSha256);
  }

  async saveAsync(job: RestoreJobRecord): Promise<RestoreJobRecord> {
    try {
      await this.runWithTransaction(async (query) => {
        await query(
          `INSERT INTO public.superadmin_restore_operations_records
             (id, snapshot_id, target_library_id, operation_type, status, reason, actor_id, checksum_verified, created_at)
           VALUES ($1, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, $9::timestamptz)`,
          [job.id, job.snapshotId, job.targetLibraryId, job.operationType, job.status, job.reason, job.actorId, job.checksumVerified, job.createdAt],
        );
        await this.recordAuditAndOutbox(query, {
          actorId: job.actorId, actorRole: job.actorRole ?? 'SUPERADMIN',
          operation: job.operationType === 'SANDBOX_DRILL' ? 'RESTORE_SANDBOX_DRILL_TRIGGERED' : 'RESTORE_OPERATION_REQUESTED',
          resourceType: job.operationType === 'SANDBOX_DRILL' ? 'restore_drill' : 'restore_operation',
          resourceId: job.id, libraryId: job.targetLibraryId,
          eventType: job.operationType === 'SANDBOX_DRILL' ? 'RESTORE.SANDBOX_DRILL.TRIGGERED' : 'RESTORE.OPERATION.REQUESTED',
          detail: job.reason,
          newValue: { jobId: job.id, snapshotId: job.snapshotId, operationType: job.operationType, status: job.status, targetLibraryId: job.targetLibraryId },
        });
      });
      return job;
    } catch (err) {
      mapPgError(err, 'RESTORE.OPERATIONS.PERSIST_FAILED', 'Failed to persist restore operation record in PostgreSQL.');
    }
  }

  async markChecksumVerifiedAsync(
    snapshotId: string,
    actor?: { actorId: string; actorRole: string },
    verificationStatus: 'VERIFIED' | 'FAILED' = 'VERIFIED',
  ): Promise<{ snapshotId: string; verified: boolean; status: string } | null> {
    try {
      const verified = verificationStatus === 'VERIFIED';
      return await this.runWithTransaction(async (query) => {
        const restoreRows = unwrapReturningRows<RestoreOperationRow>(await query(
          `UPDATE public.superadmin_restore_operations_records SET checksum_verified = $2
           WHERE snapshot_id = $1::uuid AND deleted_at IS NULL
           RETURNING id, snapshot_id::text AS snapshot_id, target_library_id::text AS target_library_id,
                     operation_type, status, reason, actor_id, checksum_verified, created_at`,
          [snapshotId, verified],
        ));
        const backupRows = unwrapReturningRows<{ id: string }>(await query(
          `UPDATE public.superadmin_backup_operations_records SET verification_status = $2, updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
          [snapshotId, verificationStatus],
        ));
        if (restoreRows.length === 0 && backupRows.length === 0) return null;
        const effectiveStatus = verified ? (restoreRows[0]?.status ?? 'VERIFIED') : 'FAILED';
        await this.recordAuditAndOutbox(query, {
          actorId: actor?.actorId ?? restoreRows[0]?.actor_id ?? '',
          actorRole: actor?.actorRole ?? 'SUPERADMIN',
          operation: verified ? 'RESTORE_SNAPSHOT_CHECKSUM_VERIFIED' : 'RESTORE_SNAPSHOT_CHECKSUM_FAILED',
          resourceType: 'backup_snapshot',
          resourceId: snapshotId,
          eventType: verified ? 'RESTORE.SNAPSHOT.CHECKSUM_VERIFIED' : 'RESTORE.SNAPSHOT.CHECKSUM_FAILED',
          detail: `${verified ? 'Verified' : 'Failed'} SHA-256 checksum for snapshot ${snapshotId}`,
          newValue: { snapshotId, checksumVerified: verified, status: effectiveStatus },
        });
        return { snapshotId, verified, status: effectiveStatus };
      });
    } catch (err) {
      if (err instanceof SuperadminRestoreOperationsConflictException) throw err;
      mapPgError(err, 'RESTORE.OPERATIONS.CHECKSUM_FAILED', 'Failed to verify snapshot checksum state in PostgreSQL.');
    }
  }
}
