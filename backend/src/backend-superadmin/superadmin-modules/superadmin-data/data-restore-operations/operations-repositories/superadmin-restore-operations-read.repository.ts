// RESPONSIBILITY: Read-only PostgreSQL queries for data-restore-operations (list, overview, snapshots, drills, library check).
// FLOW: SuperadminRestoreOperationsStoreRepository -> SuperadminRestoreOperationsReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminRestoreOperationsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import {
  mapDrillRow,
  mapOperationRow,
  mapPgError,
  mapSnapshotRow,
  toNullableIso,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-helpers.js';
import type {
  BackupSnapshotRow,
  BackupSnapshotViewRecord,
  RestoreDrillViewRecord,
  RestoreJobRecord,
  RestoreOperationRow,
  RestoreOperationsOverviewDto,
  RestoreOperationType,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-types/superadmin-restore-operations.types.js';

@Injectable()
export class SuperadminRestoreOperationsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminRestoreOperationsInternalException('RESTORE.OPERATIONS.DATASOURCE_UNAVAILABLE', 'Authoritative PostgreSQL DataSource is not initialized for restore operations.');
    }
    return this.dataSource;
  }

  async listAsync(operationType?: RestoreOperationType): Promise<readonly RestoreJobRecord[]> {
    const ds = this.assertDataSource();
    try {
      const conditions: string[] = ['deleted_at IS NULL'];
      const params: unknown[] = [];
      if (operationType) { params.push(operationType); conditions.push(`operation_type = $${params.length}`); }
      const rows = (await ds.query(
        `SELECT id, snapshot_id::text AS snapshot_id, target_library_id::text AS target_library_id,
                operation_type, status, reason, actor_id, checksum_verified, created_at
         FROM public.superadmin_restore_operations_records
         WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC, id DESC LIMIT 200`,
        params,
      )) as RestoreOperationRow[];
      return rows.map((row) => mapOperationRow(row));
    } catch (err) {
      mapPgError(err, 'RESTORE.OPERATIONS.QUERY_FAILED', 'Failed to list restore operations from PostgreSQL.');
    }
  }

  async getOverviewAsync(): Promise<RestoreOperationsOverviewDto> {
    const ds = this.assertDataSource();
    try {
      const [snapshotRows, drillRows] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS total_snapshots,
             COUNT(*) FILTER (WHERE COALESCE(verification_status, '') = 'VERIFIED'
               OR EXISTS (SELECT 1 FROM public.superadmin_restore_operations_records r
                          WHERE r.snapshot_id::text = superadmin_backup_operations_records.id
                            AND r.checksum_verified = true AND r.deleted_at IS NULL))::int AS verified_snapshots
           FROM public.superadmin_backup_operations_records
           WHERE deleted_at IS NULL AND COALESCE(kind, 'EXECUTION') = 'EXECUTION'`,
        ) as Promise<Array<{ total_snapshots: number; verified_snapshots: number }>>,
        ds.query(
          `SELECT status, checksum_verified, created_at FROM public.superadmin_restore_operations_records
           WHERE deleted_at IS NULL AND operation_type = 'SANDBOX_DRILL' ORDER BY created_at DESC, id DESC LIMIT 1`,
        ) as Promise<Array<{ status: string; checksum_verified: boolean; created_at: Date | string }>>,
      ]);
      const latest = drillRows[0];
      const drillStatus: RestoreOperationsOverviewDto['lastDrillResult']['status'] = !latest
        ? 'NOT_TESTED'
        : latest.status === 'VERIFIED_READY'
          ? 'VERIFICATION_ONLY'
          : latest.status === 'COMPLETED' && latest.checksum_verified
            ? 'PASSED'
            : latest.status === 'FAILED'
              ? 'FAILED'
              : 'RUNNING';
      return {
        totalSnapshots: Number(snapshotRows[0]?.total_snapshots ?? 0),
        verifiedSnapshots: Number(snapshotRows[0]?.verified_snapshots ?? 0),
        lastDrillResult: {
          status: drillStatus,
          simulatedRtoMinutes: null,
          executedAt: latest ? (toNullableIso(latest.created_at) ?? '') : '',
        },
        tenantIsolationGuarantee: false,
      };
    } catch (err) {
      mapPgError(err, 'RESTORE.OPERATIONS.OVERVIEW_QUERY_FAILED', 'Failed to load restore operations overview from PostgreSQL.');
    }
  }

  async listSnapshotsAsync(filters?: { scope?: string; tenantId?: string; search?: string }): Promise<BackupSnapshotViewRecord[]> {
    const ds = this.assertDataSource();
    try {
      const conditions: string[] = ['b.deleted_at IS NULL', "COALESCE(b.kind, 'EXECUTION') = 'EXECUTION'"];
      const params: string[] = [];
      if (filters?.scope && filters.scope !== 'ALL') {
        const normalizedScope = filters.scope.toUpperCase();
        if (normalizedScope === 'FULL') conditions.push(`UPPER(b.scope) IN ('FULL', 'FULL_PLATFORM', 'PLATFORM_FULL', 'GLOBAL')`);
        else if (normalizedScope === 'TENANT_ISOLATED') conditions.push(`UPPER(b.scope) IN ('TENANT_ISOLATED', 'TENANT', 'TENANT_SPECIFIC', 'TENANT_DATABASE', 'TENANT_DATABASE_ONLY', 'TENANT_SNAPSHOT', 'TENANT_DATABASES')`);
        else { params.push(normalizedScope); conditions.push(`UPPER(b.scope) = $${params.length}`); }
      }
      if (filters?.tenantId && filters.tenantId !== 'ALL') { params.push(filters.tenantId); conditions.push(`b.library_id = $${params.length}`); }
      if (filters?.search?.trim()) {
        params.push(`%${filters.search.trim()}%`);
        const idx = params.length;
        conditions.push(`(b.id ILIKE $${idx} OR COALESCE(b.snapshot_number, '') ILIKE $${idx} OR COALESCE(b.name, '') ILIKE $${idx} OR COALESCE(l.name, '') ILIKE $${idx} OR b.scope ILIKE $${idx})`);
      }
      const rows = (await ds.query(
        `SELECT b.id, b.scope, b.status, b.verification_status, b.snapshot_number, b.name, b.library_id, b.target_library_name,
                b.size_bytes, b.sha256_checksum, b.encryption_algorithm, b.storage_location, b.retention_expires_at,
                b.total_records, b.database_version, b.schema_migration_version, b.created_at, b.updated_at, l.name AS library_name,
                EXISTS (SELECT 1 FROM public.superadmin_restore_operations_records r WHERE r.snapshot_id::text = b.id AND r.checksum_verified = true AND r.deleted_at IS NULL) AS restore_checksum_verified,
                (SELECT MAX(r.created_at) FROM public.superadmin_restore_operations_records r WHERE r.snapshot_id::text = b.id AND r.operation_type = 'SANDBOX_DRILL' AND r.deleted_at IS NULL) AS last_drill_at
         FROM public.superadmin_backup_operations_records b
         LEFT JOIN public.libraries l ON l.id::text = b.library_id AND l.deleted_at IS NULL
         WHERE ${conditions.join(' AND ')} ORDER BY b.updated_at DESC, b.id DESC LIMIT 200`,
        params,
      )) as BackupSnapshotRow[];
      return rows.map((row) => mapSnapshotRow(row));
    } catch (err) {
      mapPgError(err, 'RESTORE.OPERATIONS.SNAPSHOTS_QUERY_FAILED', 'Failed to list backup snapshots from PostgreSQL.');
    }
  }

  async listDrillsAsync(): Promise<RestoreDrillViewRecord[]> {
    const rows = await this.listAsync('SANDBOX_DRILL');
    return rows.map((row) => mapDrillRow(row));
  }

  async findSnapshotArtifactAsync(snapshotId: string): Promise<{
    id: string;
    storageLocation: string | null;
    sha256Checksum: string | null;
    status: string;
  } | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT id, storage_location, sha256_checksum, status
         FROM public.superadmin_backup_operations_records
         WHERE id = $1 AND deleted_at IS NULL AND COALESCE(kind, 'EXECUTION') = 'EXECUTION' LIMIT 1`,
        [snapshotId],
      )) as Array<{ id: string; storage_location: string | null; sha256_checksum: string | null; status: string }>;
      if (!rows[0]) return null;
      return {
        id: String(rows[0].id),
        storageLocation: rows[0].storage_location ?? null,
        sha256Checksum: rows[0].sha256_checksum ?? null,
        status: String(rows[0].status ?? ''),
      };
    } catch (err) {
      mapPgError(err, 'RESTORE.OPERATIONS.SNAPSHOT_QUERY_FAILED', 'Failed to inspect backup snapshot artifact in PostgreSQL.');
    }
  }

  async libraryExistsAsync(libraryId: string): Promise<boolean> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
        [libraryId],
      )) as Array<{ id?: unknown }>;
      return rows.length > 0 && String(rows[0]?.id ?? '') === libraryId;
    } catch (err) {
      mapPgError(err, 'RESTORE.OPERATIONS.LIBRARY_QUERY_FAILED', 'Failed to verify target library in PostgreSQL.');
    }
  }
}
