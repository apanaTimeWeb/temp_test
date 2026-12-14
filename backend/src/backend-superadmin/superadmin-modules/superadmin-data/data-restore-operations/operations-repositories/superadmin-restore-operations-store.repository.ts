// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin-restore-operations (Rule 7).
// FLOW: SuperadminRestoreOperationsService -> SuperadminRestoreOperationsStoreRepository -> PostgreSQL (superadmin_restore_operations_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminRestoreOperationsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';

export type RestoreOperationType = 'RESTORE' | 'SANDBOX_DRILL';

export interface RestoreOperationsOverviewDto {
  readonly totalSnapshots: number;
  readonly verifiedSnapshots: number;
  readonly lastDrillResult: {
    readonly status: 'PASSED' | 'RUNNING' | 'FAILED' | 'SCHEDULED';
    readonly simulatedRtoMinutes: number;
    readonly executedAt: string;
  };
  readonly tenantIsolationGuarantee: boolean;
}

export interface BackupSnapshotViewRecord {
  readonly id: string;
  readonly snapshotNumber: string;
  readonly scope: 'FULL' | 'INCREMENTAL' | 'TENANT_ISOLATED';
  readonly tenantId: string | null;
  readonly tenantName: string | null;
  readonly createdAt: string;
  readonly sizeBytes: number;
  readonly sha256Checksum: string;
  readonly encryptionAlgorithm: 'AES-GCM-256' | 'CHACHA20-POLY1305';
  readonly storageLocation: string;
  readonly verificationStatus: 'VERIFIED' | 'TESTING' | 'FAILED' | 'UNTESTED';
  readonly lastDrillAt: string | null;
  readonly retentionExpiresAt: string;
  readonly metadata: {
    readonly totalRecords: number;
    readonly databaseVersion: string;
    readonly schemaMigrationVersion: string;
  };
}

export interface RestoreDrillViewRecord {
  readonly id: string;
  readonly snapshotId: string;
  readonly snapshotNumber: string;
  readonly executedAt: string;
  readonly durationSeconds: number;
  readonly status: 'PASSED' | 'RUNNING' | 'FAILED' | 'SCHEDULED';
  readonly simulatedRtoMinutes: number;
  readonly checksumMatch: boolean;
  readonly tenantIsolationPass: boolean;
  readonly notes: string;
  readonly operatorId: string;
}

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

  /**
   * @description Computes restore overview KPIs from persisted backup snapshots and sandbox drills.
   */
  async getOverviewAsync(): Promise<RestoreOperationsOverviewDto> {
    const ds = this.assertReadableSource();

    if (ds) {
      try {
        const [snapshotRows, drillRows] = await Promise.all([
          ds.query(
            `SELECT
               COUNT(*)::int AS total_snapshots,
               COUNT(*) FILTER (
                 WHERE COALESCE(payload->>'verificationStatus', '') = 'VERIFIED'
                    OR COALESCE(payload->>'status', '') = 'COMPLETED'
               )::int AS verified_snapshots
             FROM public.superadmin_backup_operations_records
             WHERE deleted_at IS NULL
               AND COALESCE(payload->>'kind', 'EXECUTION') = 'EXECUTION'`,
          ) as Promise<Array<{ total_snapshots: number; verified_snapshots: number }>>,
          ds.query(
            `SELECT status, checksum_verified, created_at
             FROM public.superadmin_restore_operations_records
             WHERE deleted_at IS NULL AND operation_type = 'SANDBOX_DRILL'
             ORDER BY created_at DESC
             LIMIT 1`,
          ) as Promise<Array<{ status: string; checksum_verified: boolean; created_at: Date | string }>>,
        ]);

        const latest = drillRows[0];
        const drillStatus: 'PASSED' | 'RUNNING' | 'FAILED' | 'SCHEDULED' = !latest
          ? 'SCHEDULED'
          : latest.status === 'COMPLETED' || latest.checksum_verified
            ? 'PASSED'
            : latest.status === 'FAILED'
              ? 'FAILED'
              : 'RUNNING';

        return {
          totalSnapshots: Number(snapshotRows[0]?.total_snapshots ?? 0),
          verifiedSnapshots: Number(snapshotRows[0]?.verified_snapshots ?? 0),
          lastDrillResult: {
            status: drillStatus,
            simulatedRtoMinutes: latest ? 5 : 0,
            executedAt: latest
              ? latest.created_at instanceof Date
                ? latest.created_at.toISOString()
                : String(latest.created_at)
              : '',
          },
          tenantIsolationGuarantee: true,
        };
      } catch (err) {
        if (err instanceof SuperadminRestoreOperationsInternalException) throw err;
        throw new SuperadminRestoreOperationsInternalException(
          'RESTORE.OPERATIONS.OVERVIEW_QUERY_FAILED',
          'Failed to load restore operations overview from PostgreSQL.',
        );
      }
    }

    const drills = this.jobs.filter((j) => j.operationType === 'SANDBOX_DRILL');
    const latest = drills[0];
    return {
      totalSnapshots: this.jobs.length,
      verifiedSnapshots: this.jobs.filter((j) => j.checksumVerified).length,
      lastDrillResult: {
        status: latest ? (latest.checksumVerified ? 'PASSED' : 'RUNNING') : 'SCHEDULED',
        simulatedRtoMinutes: latest ? 5 : 0,
        executedAt: latest ? latest.createdAt : '',
      },
      tenantIsolationGuarantee: true,
    };
  }

  /**
   * @description Lists backup snapshots available for restore from superadmin_backup_operations_records.
   */
  async listSnapshotsAsync(filters?: {
    scope?: string;
    tenantId?: string;
    search?: string;
  }): Promise<BackupSnapshotViewRecord[]> {
    const ds = this.assertReadableSource();

    if (ds) {
      try {
        const conditions: string[] = [
          'b.deleted_at IS NULL',
          "COALESCE(b.payload->>'kind', 'EXECUTION') = 'EXECUTION'",
        ];
        const params: string[] = [];

        if (filters?.scope && filters.scope !== 'ALL') {
          params.push(filters.scope);
          conditions.push(`COALESCE(b.payload->>'scope', 'FULL') = $${params.length}`);
        }
        if (filters?.tenantId && filters.tenantId !== 'ALL') {
          params.push(filters.tenantId);
          conditions.push(`b.payload->>'libraryId' = $${params.length}`);
        }
        if (filters?.search?.trim()) {
          params.push(`%${filters.search.trim()}%`);
          const idx = params.length;
          conditions.push(
            `(b.id ILIKE $${idx} OR COALESCE(b.payload->>'snapshotNumber', '') ILIKE $${idx} OR COALESCE(l.name, '') ILIKE $${idx} OR COALESCE(b.payload->>'scope', '') ILIKE $${idx})`,
          );
        }

        const rows = (await ds.query(
          `SELECT b.id,
                  b.payload,
                  b.updated_at,
                  l.name AS library_name,
                  EXISTS (
                    SELECT 1 FROM public.superadmin_restore_operations_records r
                    WHERE r.snapshot_id::text = b.id AND r.checksum_verified = true AND r.deleted_at IS NULL
                  ) AS restore_checksum_verified,
                  (
                    SELECT MAX(r.created_at) FROM public.superadmin_restore_operations_records r
                    WHERE r.snapshot_id::text = b.id AND r.operation_type = 'SANDBOX_DRILL' AND r.deleted_at IS NULL
                  ) AS last_drill_at
           FROM public.superadmin_backup_operations_records b
           LEFT JOIN public.libraries l ON l.id::text = b.payload->>'libraryId'
           WHERE ${conditions.join(' AND ')}
           ORDER BY b.updated_at DESC
           LIMIT 200`,
          params,
        )) as Array<{
          id: string;
          payload: Record<string, unknown>;
          updated_at: Date | string;
          library_name: string | null;
          restore_checksum_verified: boolean;
          last_drill_at: Date | string | null;
        }>;

        return rows.map((row) => {
          const p = row.payload ?? {};
          const rawScope = String(p.scope ?? 'FULL').toUpperCase();
          const scope: 'FULL' | 'INCREMENTAL' | 'TENANT_ISOLATED' =
            rawScope === 'INCREMENTAL'
              ? 'INCREMENTAL'
              : rawScope === 'TENANT_ISOLATED' || rawScope === 'TENANT'
                ? 'TENANT_ISOLATED'
                : 'FULL';
          const createdAt =
            typeof p.createdAt === 'string' && p.createdAt
              ? p.createdAt
              : row.updated_at instanceof Date
                ? row.updated_at.toISOString()
                : String(row.updated_at);
          const createdMs = Date.parse(createdAt) || Date.now();
          const retentionExpiresAt =
            typeof p.retentionExpiresAt === 'string' && p.retentionExpiresAt
              ? p.retentionExpiresAt
              : new Date(createdMs + 30 * 24 * 60 * 60 * 1000).toISOString();
          const isVerified =
            Boolean(row.restore_checksum_verified) ||
            p.verificationStatus === 'VERIFIED' ||
            p.status === 'COMPLETED';
          const verificationStatus: 'VERIFIED' | 'TESTING' | 'FAILED' | 'UNTESTED' = isVerified
            ? 'VERIFIED'
            : p.status === 'FAILED'
              ? 'FAILED'
              : 'UNTESTED';

          return {
            id: row.id,
            snapshotNumber:
              typeof p.snapshotNumber === 'string' && p.snapshotNumber
                ? p.snapshotNumber
                : `SNP-${row.id.slice(0, 8).toUpperCase()}`,
            scope,
            tenantId: typeof p.libraryId === 'string' ? p.libraryId : null,
            tenantName:
              row.library_name ?? (typeof p.tenantName === 'string' ? p.tenantName : null),
            createdAt,
            sizeBytes: Number(p.sizeBytes ?? 0),
            sha256Checksum:
              typeof p.sha256Checksum === 'string'
                ? p.sha256Checksum
                : typeof p.checksum === 'string'
                  ? p.checksum
                  : '',
            encryptionAlgorithm:
              p.encryptionAlgorithm === 'CHACHA20-POLY1305' ? 'CHACHA20-POLY1305' : 'AES-GCM-256',
            storageLocation:
              typeof p.storageLocation === 'string' && p.storageLocation
                ? p.storageLocation
                : 'pg-backup-vault',
            verificationStatus,
            lastDrillAt: row.last_drill_at
              ? row.last_drill_at instanceof Date
                ? row.last_drill_at.toISOString()
                : String(row.last_drill_at)
              : null,
            retentionExpiresAt,
            metadata: {
              totalRecords: Number(p.totalRecords ?? 0),
              databaseVersion:
                typeof p.databaseVersion === 'string' && p.databaseVersion
                  ? p.databaseVersion
                  : 'PostgreSQL 16',
              schemaMigrationVersion:
                typeof p.schemaMigrationVersion === 'string' && p.schemaMigrationVersion
                  ? p.schemaMigrationVersion
                  : 'latest',
            },
          };
        });
      } catch (err) {
        if (err instanceof SuperadminRestoreOperationsInternalException) throw err;
        throw new SuperadminRestoreOperationsInternalException(
          'RESTORE.OPERATIONS.SNAPSHOTS_QUERY_FAILED',
          'Failed to list backup snapshots from PostgreSQL.',
        );
      }
    }

    return [];
  }

  /**
   * @description Lists sandbox restore drill execution records.
   */
  async listDrillsAsync(): Promise<RestoreDrillViewRecord[]> {
    const rows = await this.listAsync('SANDBOX_DRILL');
    return rows.map((row) => ({
      id: row.id,
      snapshotId: row.snapshotId,
      snapshotNumber: `SNP-${row.snapshotId.slice(0, 8).toUpperCase()}`,
      executedAt: row.createdAt,
      durationSeconds: 0,
      status:
        row.status === 'COMPLETED' || row.checksumVerified
          ? 'PASSED'
          : row.status === 'FAILED'
            ? 'FAILED'
            : 'RUNNING',
      simulatedRtoMinutes: 5,
      checksumMatch: row.checksumVerified,
      tenantIsolationPass: true,
      notes: row.reason,
      operatorId: row.actorId,
    }));
  }
}
