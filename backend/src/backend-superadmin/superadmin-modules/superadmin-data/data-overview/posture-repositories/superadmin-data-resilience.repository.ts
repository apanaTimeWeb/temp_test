// RESPONSIBILITY: Write/command persistence layer for data-overview: executes real pg_dump backups, SHA-256 + pg_restore --list integrity drills, and verified backup downloads.
// FLOW: SuperadminDataResilienceService -> SuperadminDataResilienceRepository -> backup-engine.helper.ts | PostgreSQL

import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource, EntityManager } from 'typeorm';

import {
  SuperadminDataResilienceConflictException,
  SuperadminDataResilienceInternalException,
  SuperadminDataResilienceNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import {
  executeLocalPgDumpAsync,
  resolveSafeBackupPath,
  verifyDumpArchiveAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-backup-engine.helper.js';
import { mapPgError, toNullableIso, toNullableUuid } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-helpers.js';
import { SuperadminDataResilienceReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-read.repository.js';
import type {
  DataOverviewActivityRecord, DataOverviewMetricsRecord, DataOverviewRpoRtoRecord,
  DataOverviewStorageCategoryRecord, DataResiliencePostureRecord, QuickBackupCommandRecord, RestoreDrillCommandRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-types/superadmin-data-resilience.types.js';

export type {
  DataOverviewActivityRecord, DataOverviewMetricsRecord, DataOverviewRpoRtoRecord,
  DataOverviewStorageCategoryRecord, DataResiliencePostureRecord, QuickBackupCommandRecord, RestoreDrillCommandRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-types/superadmin-data-resilience.types.js';

const UPSERT_BACKUP_SQL = `INSERT INTO public.superadmin_backup_operations_records (
  id, kind, name, snapshot_id, snapshot_name, scope, backup_type, encryption_mode, encryption_algorithm,
  dual_region_sync, reason, status, verification_status, size_bytes, sha256_checksum, storage_location,
  duration_seconds, total_records, last_run_status, last_run_timestamp, actor_id, actor_role, created_at, updated_at
) VALUES (
  $1, 'EXECUTION', $2, $3, $4, $5, $6, $7, $8,
  $9, $10, $11, $12, $13, $14, $15,
  $16, $17, $11, $18, $19, $20, $21::timestamptz, NOW()
) ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status, verification_status = EXCLUDED.verification_status,
  size_bytes = EXCLUDED.size_bytes, sha256_checksum = EXCLUDED.sha256_checksum,
  storage_location = EXCLUDED.storage_location, duration_seconds = EXCLUDED.duration_seconds,
  total_records = EXCLUDED.total_records, last_run_status = EXCLUDED.last_run_status,
  last_run_timestamp = EXCLUDED.last_run_timestamp, encryption_mode = EXCLUDED.encryption_mode,
  encryption_algorithm = EXCLUDED.encryption_algorithm, reason = EXCLUDED.reason, updated_at = NOW()
WHERE public.superadmin_backup_operations_records.deleted_at IS NULL
RETURNING id, snapshot_id, snapshot_name, scope, backup_type, encryption_mode, dual_region_sync, reason, status, verification_status, size_bytes, sha256_checksum, storage_location, duration_seconds, actor_id, actor_role, created_at`;

@Injectable()
export class SuperadminDataResilienceRepository {
  private readonly reader: SuperadminDataResilienceReadRepository;

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() readRepository?: SuperadminDataResilienceReadRepository,
  ) {
    this.reader = readRepository ?? new SuperadminDataResilienceReadRepository(dataSource);
  }

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminDataResilienceInternalException('PostgreSQL DataSource is not initialized for data resilience posture', 'DATA_RESILIENCE.DATASOURCE_UNAVAILABLE');
    }
    return this.dataSource;
  }

  private async runWithTransaction<T>(fn: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = this.assertReady();
    if (typeof ds.transaction === 'function') return ds.transaction(async (m: EntityManager) => fn((sql, params) => m.query(sql, params)));
    return fn((sql, params) => ds.query(sql, params));
  }

  private async recordAuditAndOutbox(
    query: (sql: string, params?: unknown[]) => Promise<unknown>,
    input: { actorId: string; actorRole: string; operation: string; resourceType: string; resourceId: string; eventType: string; detail: string; newValue: Record<string, unknown> },
  ): Promise<void> {
    const outboxId = randomUUID();
    await query(
      `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, device, detail, library_id, old_value, new_value, ip_address, created_at)
       VALUES ($1, $2, $3, $4, NOW(), 'SUCCESS', $5, $6::text, $7, NULL, NULL, $8, NULL, NULL, $9::jsonb, NULL, NOW())`,
      [randomUUID(), toNullableUuid(input.actorId), input.actorRole, input.operation, input.resourceType, input.resourceId, randomUUID(), input.detail, JSON.stringify(input.newValue)],
    );
    await query(
      `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, published_at, attempt_count, status)
       VALUES ($1, $2, $3, $4, $5::jsonb, 1, NOW(), NULL, 0, 'PENDING')`,
      [outboxId, randomUUID(), input.eventType, toNullableUuid(input.resourceId) ?? outboxId, JSON.stringify({ resourceId: input.resourceId, actorId: input.actorId, ...input.newValue })],
    );
  }

  getPostureAsync(): Promise<DataResiliencePostureRecord> { return this.reader.getPostureAsync(); }
  getOverviewMetricsAsync(): Promise<DataOverviewMetricsRecord> { return this.reader.getOverviewMetricsAsync(); }
  getRpoRtoStatusAsync(): Promise<DataOverviewRpoRtoRecord> { return this.reader.getRpoRtoStatusAsync(); }
  getRecentActivityAsync(): Promise<DataOverviewActivityRecord[]> { return this.reader.getRecentActivityAsync(); }
  getStorageBreakdownAsync(): Promise<DataOverviewStorageCategoryRecord[]> { return this.reader.getStorageBreakdownAsync(); }

  async queueQuickBackupAsync(entry: QuickBackupCommandRecord): Promise<QuickBackupCommandRecord> {
    const resolvedName = entry.snapshotName ?? entry.scope;
    const backupId = toNullableUuid(entry.id) ?? randomUUID();
    const nowIso = new Date().toISOString();
    try {
      const artifact = entry.status === 'QUEUED' ? await executeLocalPgDumpAsync(backupId).catch((err) => ({ error: err })) : null;
      const failed = artifact && 'error' in artifact;
      const okArtifact = artifact && !('error' in artifact) ? artifact : null;
      const finalStatus = okArtifact ? 'COMPLETED' : failed ? 'FAILED' : entry.status;
      const verifyStatus = okArtifact ? 'VERIFIED' : failed ? 'FAILED' : 'PENDING';
      const detail = okArtifact
        ? `${entry.reason ?? resolvedName} (${(okArtifact.sizeBytes / 1048576).toFixed(2)} MB, SHA-256 verified)`
        : failed ? `Local pg_dump failed: ${artifact.error instanceof Error ? artifact.error.message.slice(0, 120) : 'engine error'}` : (entry.reason ?? `Queued ${resolvedName}`);

      const saved = await this.runWithTransaction(async (query) => {
        const rows = (await query(UPSERT_BACKUP_SQL, [
          backupId, resolvedName, backupId, entry.snapshotName ?? null, entry.scope, entry.backupType ?? null,
          'NONE', 'UNENCRYPTED_LOCAL_DUMP', false, detail, finalStatus, verifyStatus,
          okArtifact?.sizeBytes ?? null, okArtifact?.sha256Checksum ?? null, okArtifact?.storageLocation ?? null,
          okArtifact?.durationSeconds ?? null, okArtifact?.dumpEntryCount ?? null, nowIso,
          entry.actorId, entry.actorRole ?? null, entry.createdAt,
        ])) as Array<Record<string, unknown>>;
        const r = rows[0];
        if (!r) throw new SuperadminDataResilienceConflictException('DATA_RESILIENCE.BACKUP_DELETED', 'Cannot overwrite a soft-deleted quick backup record.');
        await this.recordAuditAndOutbox(query, {
          actorId: entry.actorId, actorRole: entry.actorRole ?? 'SUPERADMIN',
          operation: okArtifact ? 'DATA_OVERVIEW_QUICK_BACKUP_COMPLETED' : failed ? 'DATA_OVERVIEW_QUICK_BACKUP_FAILED' : 'DATA_OVERVIEW_QUICK_BACKUP_QUEUED',
          resourceType: 'backup_snapshot', resourceId: backupId, eventType: 'DATA_OVERVIEW.QUICK_BACKUP.QUEUED',
          detail, newValue: { snapshotId: backupId, status: finalStatus, sizeBytes: okArtifact?.sizeBytes ?? null, sha256Checksum: okArtifact?.sha256Checksum ?? null },
        });
        return r;
      });
      if (failed) throw new SuperadminDataResilienceInternalException(detail, 'DATA_RESILIENCE.QUICK_BACKUP_FAILED');
      return {
        id: String(saved.id), snapshotId: String(saved.snapshot_id ?? saved.id),
        ...(saved.snapshot_name != null ? { snapshotName: String(saved.snapshot_name) } : {}),
        scope: String(saved.scope ?? entry.scope),
        encryptionMode: 'NONE', dualRegionSync: false,
        reason: String(saved.reason ?? detail),
        status: String(saved.status ?? finalStatus) as QuickBackupCommandRecord['status'],
        ...(saved.size_bytes != null ? { sizeBytes: Number(saved.size_bytes) } : {}),
        ...(saved.sha256_checksum != null ? { sha256Checksum: String(saved.sha256_checksum) } : {}),
        ...(saved.duration_seconds != null ? { durationSeconds: Number(saved.duration_seconds) } : {}),
        ...(saved.verification_status != null ? { verificationStatus: String(saved.verification_status) } : {}),
        actorId: String(saved.actor_id ?? entry.actorId),
        createdAt: toNullableIso(saved.created_at as Date | string | null | undefined) ?? entry.createdAt,
      };
    } catch (error: unknown) {
      mapPgError(error, 'DATA_RESILIENCE.QUICK_BACKUP_FAILED', 'Failed to execute local PostgreSQL backup snapshot');
    }
  }

  async runRestoreDrillAsync(input: { drillId: string; actorId: string; actorRole?: string }): Promise<RestoreDrillCommandRecord> {
    const startMs = performance.now();
    try {
      const ds = this.assertReady();
      const latestRows = (await ds.query(
        `SELECT id::text AS id, storage_location, sha256_checksum FROM public.superadmin_backup_operations_records
          WHERE deleted_at IS NULL AND COALESCE(kind, 'EXECUTION') <> 'SCHEDULE' AND UPPER(status) = 'COMPLETED'
            AND storage_location IS NOT NULL AND sha256_checksum IS NOT NULL
          ORDER BY updated_at DESC, id DESC LIMIT 1`,
      )) as Array<{ id?: string; storage_location?: string; sha256_checksum?: string }>;
      const latest = latestRows[0];
      if (!latest?.id || !latest.storage_location) {
        throw new SuperadminDataResilienceConflictException('DATA_RESILIENCE.NO_COMPLETED_BACKUP', 'Create a verified local backup snapshot before running an integrity drill.');
      }
      const verified = await verifyDumpArchiveAsync(latest.storage_location, latest.sha256_checksum ?? null);
      const durationMs = Math.max(1, Math.round(performance.now() - startMs));
      const status: RestoreDrillCommandRecord['status'] = verified.checksumMatch && verified.entryCount > 0 ? 'COMPLETED' : 'FAILED';
      const reason = verified.checksumMatch
        ? `SHA-256 matched & pg_restore --list read ${verified.tableEntries} tables (${verified.entryCount} TOC entries) in ${durationMs}ms`
        : `SHA-256 mismatch on backup ${latest.id}`;
      await this.runWithTransaction(async (query) => {
        await query(
          `INSERT INTO public.superadmin_restore_operations_records (id, snapshot_id, target_library_id, operation_type, status, reason, actor_id, checksum_verified)
           VALUES ($1, $2::uuid, NULL, 'SANDBOX_DRILL', $3, $4, $5, $6)`,
          [input.drillId, latest.id, status, reason, input.actorId, verified.checksumMatch],
        );
        await this.recordAuditAndOutbox(query, {
          actorId: input.actorId, actorRole: input.actorRole ?? 'SUPERADMIN', operation: 'DATA_OVERVIEW_RESTORE_DRILL_EXECUTED',
          resourceType: 'restore_drill', resourceId: input.drillId, eventType: 'DATA_OVERVIEW.RESTORE_DRILL.EXECUTED',
          detail: reason, newValue: { drillId: input.drillId, snapshotId: latest.id, tablesVerified: verified.tableEntries, durationMs, checksumVerified: verified.checksumMatch },
        });
      });
      return { drillId: input.drillId, snapshotId: latest.id, status, checksumVerified: verified.checksumMatch, durationMs, tablesVerified: verified.tableEntries, actorId: input.actorId, executedAt: new Date().toISOString() };
    } catch (error: unknown) {
      mapPgError(error, 'DATA_RESILIENCE.RESTORE_DRILL_FAILED', 'Failed to verify local backup archive integrity');
    }
  }

  async readVerifiedBackupFileAsync(backupId: string): Promise<{ buffer: Buffer; fileName: string; sha256Checksum: string }> {
    const ds = this.assertReady();
    const rows = (await ds.query(
      `SELECT id::text AS id, snapshot_name, storage_location, sha256_checksum FROM public.superadmin_backup_operations_records
        WHERE id = $1 AND deleted_at IS NULL AND UPPER(status) = 'COMPLETED' AND storage_location IS NOT NULL LIMIT 1`,
      [backupId],
    )) as Array<{ id?: string; snapshot_name?: string; storage_location?: string; sha256_checksum?: string }>;
    const row = rows[0];
    if (!row?.storage_location) throw new SuperadminDataResilienceNotFoundException('DATA_RESILIENCE.BACKUP_NOT_FOUND', 'Completed local backup file was not found.');
    const buffer = await readFile(resolveSafeBackupPath(row.storage_location));
    const safeName = `${String(row.snapshot_name || `backup-${backupId.slice(0, 8)}`).replace(/[^a-zA-Z0-9._-]+/g, '_')}.dump`;
    return { buffer, fileName: safeName, sha256Checksum: String(row.sha256_checksum ?? '') };
  }
}
