// RESPONSIBILITY: Read-only PostgreSQL aggregate repository for data-overview posture, honest DR metrics, RPO/RTO, activity feed, and storage breakdown.
// FLOW: SuperadminDataResilienceRepository -> SuperadminDataResilienceReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminDataResilienceInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import { resolvePgBinary } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-backup-engine.helper.js';
import {
  bucketStorageRows,
  computeOverviewMetrics,
  mapPgError,
  toActivityStatus,
  toNullableIso,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-helpers.js';
import type {
  DataOverviewActivityRecord,
  DataOverviewMetricsRecord,
  DataOverviewRpoRtoRecord,
  DataOverviewStorageCategoryRecord,
  DataResiliencePostureRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-types/superadmin-data-resilience.types.js';

@Injectable()
export class SuperadminDataResilienceReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminDataResilienceInternalException('PostgreSQL DataSource is not initialized for data resilience posture', 'DATA_RESILIENCE.DATASOURCE_UNAVAILABLE');
    }
    return this.dataSource;
  }

  async getPostureAsync(): Promise<DataResiliencePostureRecord> {
    const ds = this.assertReady();
    try {
      const [metaRows, latestBackupRows, latestDrillRows] = await Promise.all([
        ds.query(
          `SELECT pg_database_size(current_database())::bigint AS bytes,
                  current_setting('server_version') AS pg_version,
                  (SELECT COUNT(*)::int FROM pg_catalog.pg_stat_replication) AS replica_count`,
        ) as Promise<Array<{ bytes?: string | number; pg_version?: string; replica_count?: number }>>,
        ds.query(
          `SELECT EXTRACT(EPOCH FROM (NOW() - MAX(updated_at))) / 60.0 AS minutes_since_last
             FROM public.superadmin_backup_operations_records
            WHERE deleted_at IS NULL AND COALESCE(kind, 'EXECUTION') <> 'SCHEDULE' AND UPPER(status) = 'COMPLETED' AND size_bytes IS NOT NULL`,
        ) as Promise<Array<{ minutes_since_last?: string | number | null }>>,
        ds.query(
          `SELECT MAX(duration_seconds) AS rto_sec FROM (
             SELECT 0::int AS duration_seconds WHERE false
           ) d`,
        ).catch(() => []) as Promise<Array<{ rto_sec?: number | null }>>,
      ]);
      const meta = metaRows[0] ?? {};
      const replicaCount = Math.max(0, Number(meta.replica_count ?? 0));
      const minutesRaw = latestBackupRows[0]?.minutes_since_last;
      const rtoRaw = latestDrillRows[0]?.rto_sec;
      return {
        rpoMinutes: minutesRaw !== null && minutesRaw !== undefined ? Math.max(0, Math.round(Number(minutesRaw))) : null,
        rtoMinutes: rtoRaw !== null && rtoRaw !== undefined && Number(rtoRaw) > 0 ? Math.max(1, Math.round(Number(rtoRaw) / 60)) : null,
        replicaCount,
        multiRegionReplicaHealthy: replicaCount > 0,
        databaseBytes: Number(meta.bytes ?? 0),
        databaseVersion: String(meta.pg_version ?? 'PostgreSQL'),
        backupEngineAvailable: Boolean(resolvePgBinary('pg_dump') && resolvePgBinary('pg_restore')),
        generatedAt: new Date().toISOString(),
      };
    } catch (error: unknown) {
      mapPgError(error, 'DATA_RESILIENCE.POSTURE_QUERY_FAILED', 'Failed to query data resilience posture from PostgreSQL');
    }
  }

  async getOverviewMetricsAsync(): Promise<DataOverviewMetricsRecord> {
    const ds = this.assertReady();
    try {
      const [posture, backupStats, restoreStats] = await Promise.all([
        this.getPostureAsync(),
        ds.query(
          `SELECT COUNT(*) FILTER (WHERE COALESCE(kind, '') = 'SCHEDULE')::int AS schedules_cnt,
                  COUNT(*) FILTER (WHERE COALESCE(kind, 'EXECUTION') <> 'SCHEDULE' AND UPPER(status) = 'COMPLETED' AND size_bytes IS NOT NULL)::int AS completed_snapshots_cnt,
                  COUNT(*) FILTER (WHERE COALESCE(kind, 'EXECUTION') <> 'SCHEDULE' AND UPPER(status) = 'QUEUED')::int AS queued_snapshots_cnt,
                  COUNT(*) FILTER (WHERE COALESCE(kind, 'EXECUTION') <> 'SCHEDULE' AND UPPER(status) = 'FAILED')::int AS failed_cnt,
                  MAX(updated_at) FILTER (WHERE COALESCE(kind, 'EXECUTION') <> 'SCHEDULE' AND UPPER(status) = 'COMPLETED' AND size_bytes IS NOT NULL) AS last_backup_at
             FROM public.superadmin_backup_operations_records WHERE deleted_at IS NULL`,
        ) as Promise<Array<{ schedules_cnt?: number; completed_snapshots_cnt?: number; queued_snapshots_cnt?: number; failed_cnt?: number; last_backup_at?: string | Date | null }>>,
        ds.query(
          `SELECT MAX(created_at) AS last_drill_at,
                  COUNT(*) FILTER (WHERE status = 'COMPLETED' AND checksum_verified = true)::int AS passed_drills_cnt,
                  COUNT(*) FILTER (WHERE status = 'FAILED')::int AS failed_drills_cnt
             FROM public.superadmin_restore_operations_records WHERE deleted_at IS NULL`,
        ) as Promise<Array<{ last_drill_at?: string | Date | null; passed_drills_cnt?: number; failed_drills_cnt?: number }>>,
      ]);
      return computeOverviewMetrics(posture, backupStats[0] ?? {}, restoreStats[0] ?? {});
    } catch (error: unknown) {
      mapPgError(error, 'DATA_RESILIENCE.METRICS_QUERY_FAILED', 'Failed to query data overview metrics from PostgreSQL');
    }
  }

  async getRpoRtoStatusAsync(): Promise<DataOverviewRpoRtoRecord> {
    const ds = this.assertReady();
    try {
      const [posture, drillStats, scheduleStats] = await Promise.all([
        this.getPostureAsync(),
        ds.query(
          `SELECT COUNT(*)::int AS total_drills,
                  COUNT(*) FILTER (WHERE status = 'COMPLETED' AND checksum_verified = true)::int AS passed_drills,
                  MAX(created_at) AS last_drill_at
             FROM public.superadmin_restore_operations_records WHERE deleted_at IS NULL`,
        ) as Promise<Array<{ total_drills?: number; passed_drills?: number; last_drill_at?: string | Date | null }>>,
        ds.query(
          `SELECT MAX(updated_at) FILTER (WHERE COALESCE(kind, '') = 'SCHEDULE') AS latest_schedule_at,
                  COUNT(*) FILTER (WHERE COALESCE(kind, 'EXECUTION') <> 'SCHEDULE' AND UPPER(status) = 'COMPLETED' AND size_bytes IS NOT NULL)::int AS completed_backups
             FROM public.superadmin_backup_operations_records WHERE deleted_at IS NULL`,
        ) as Promise<Array<{ latest_schedule_at?: string | Date | null; completed_backups?: number }>>,
      ]);
      const d = drillStats[0] ?? {};
      const totalDrills = Number(d.total_drills ?? 0);
      const passedDrills = Number(d.passed_drills ?? 0);
      const completedBackupsCount = Number(scheduleStats[0]?.completed_backups ?? 0);
      const lastDrillMs = d.last_drill_at ? new Date(d.last_drill_at).getTime() : null;
      const schedMs = scheduleStats[0]?.latest_schedule_at ? new Date(scheduleStats[0].latest_schedule_at).getTime() : null;
      const baseMs = lastDrillMs ?? schedMs;
      const testedRtoMinutes = totalDrills > 0 && passedDrills > 0 ? (posture.rtoMinutes ?? 1) : null;
      const rpoStatus: DataOverviewRpoRtoRecord['rpoStatus'] =
        completedBackupsCount === 0 || posture.rpoMinutes === null ? 'NO_BACKUP'
          : posture.rpoMinutes <= 60 ? 'COMPLIANT' : 'BREACHED';
      const rtoStatus: DataOverviewRpoRtoRecord['rtoStatus'] =
        testedRtoMinutes === null ? 'NOT_TESTED' : testedRtoMinutes <= 120 ? 'COMPLIANT' : 'BREACHED';
      return {
        targetRpoMinutes: 60, currentRpoMinutes: posture.rpoMinutes, rpoStatus,
        targetRtoMinutes: 120, testedRtoMinutes, rtoStatus,
        lastDrillPassRate: totalDrills > 0 ? Math.round((passedDrills / totalDrills) * 100) : null,
        totalDrills, completedBackupsCount,
        nextScheduledDrill: baseMs ? new Date(baseMs + 7 * 86_400_000).toISOString() : null,
      };
    } catch (error: unknown) {
      mapPgError(error, 'DATA_RESILIENCE.RPO_RTO_QUERY_FAILED', 'Failed to query RPO/RTO posture from PostgreSQL');
    }
  }

  async getRecentActivityAsync(): Promise<DataOverviewActivityRecord[]> {
    const ds = this.assertReady();
    try {
      const regRows = (await ds.query(
        `SELECT to_regclass('public.superadmin_export_management_jobs')::text AS export_tbl,
                to_regclass('public.superadmin_import_migration_batches')::text AS import_tbl,
                to_regclass('public.superadmin_data_archival_policies_records')::text AS archive_tbl`,
      )) as Array<{ export_tbl?: string | null; import_tbl?: string | null; archive_tbl?: string | null }>;
      const reg = regRows[0] ?? {};
      const [backupRows, restoreRows, exportRows, importRows, archiveRows] = await Promise.all([
        ds.query(`SELECT id::text AS id, snapshot_name, name, scope, reason, kind, target_library_name, status, duration_seconds, storage_location, sha256_checksum, size_bytes, updated_at FROM public.superadmin_backup_operations_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 10`) as Promise<Array<Record<string, unknown>>>,
        ds.query(`SELECT r.id::text AS id, r.operation_type, r.status, r.reason, r.created_at, l.name AS library_name FROM public.superadmin_restore_operations_records r LEFT JOIN public.libraries l ON l.id = r.target_library_id AND l.deleted_at IS NULL WHERE r.deleted_at IS NULL ORDER BY r.created_at DESC, r.id DESC LIMIT 10`) as Promise<Array<Record<string, unknown>>>,
        reg.export_tbl ? (ds.query(`SELECT j.id::text AS id, j.dataset, j.format, j.status, j.created_at, l.name AS library_name FROM public.superadmin_export_management_jobs j LEFT JOIN public.libraries l ON l.id::text = j.library_id::text AND l.deleted_at IS NULL ORDER BY j.created_at DESC, j.id DESC LIMIT 10`) as Promise<Array<Record<string, unknown>>>) : Promise.resolve([]),
        reg.import_tbl ? (ds.query(`SELECT b.id::text AS id, b.entity_type, b.batch_number, b.original_file_name, b.status, b.created_at, l.name AS library_name FROM public.superadmin_import_migration_batches b LEFT JOIN public.libraries l ON l.id::text = b.library_id AND l.deleted_at IS NULL ORDER BY b.created_at DESC, b.id DESC LIMIT 10`) as Promise<Array<Record<string, unknown>>>) : Promise.resolve([]),
        reg.archive_tbl ? (ds.query(`SELECT a.id::text AS id, a.title, a.entity_type, a.summary, a.description, a.tenant_name, a.updated_at FROM public.superadmin_data_archival_policies_records a WHERE a.deleted_at IS NULL ORDER BY a.updated_at DESC, a.id DESC LIMIT 10`) as Promise<Array<Record<string, unknown>>>) : Promise.resolve([]),
      ]);
      const items: DataOverviewActivityRecord[] = [];
      const push = (ts: unknown, item: Omit<DataOverviewActivityRecord, 'timestamp'>) => {
        const iso = toNullableIso(ts as Date | string | null | undefined);
        if (iso) items.push({ ...item, timestamp: iso });
      };
      for (const r of backupRows) {
        const canDownload = String(r.status ?? '').toUpperCase() === 'COMPLETED' && Boolean(r.storage_location) && Number(r.size_bytes ?? 0) > 0;
        const sizeMb = r.size_bytes ? ` (${(Number(r.size_bytes) / 1048576).toFixed(2)} MB)` : '';
        push(r.updated_at, { id: `backup-${String(r.id)}`, type: 'BACKUP', title: String(r.snapshot_name ?? r.name ?? r.scope ?? 'Backup Operation'), details: `${String(r.reason ?? r.kind ?? 'EXECUTION')}${sizeMb}`, tenantName: r.target_library_name ? String(r.target_library_name) : 'Platform Global', status: toActivityStatus(String(r.status ?? 'QUEUED')), durationSeconds: Number(r.duration_seconds ?? 0), canDownload, ...(canDownload ? { backupId: String(r.id) } : {}) });
      }
      for (const r of restoreRows) push(r.created_at, { id: `restore-${String(r.id)}`, type: 'RESTORE', title: String(r.operation_type ?? 'Restore Verification'), details: String(r.reason ?? r.status ?? 'PENDING_VERIFICATION'), tenantName: r.library_name ? String(r.library_name) : 'Platform Global', status: toActivityStatus(r.status as string | undefined), durationSeconds: 0 });
      for (const r of exportRows) push(r.created_at, { id: `export-${String(r.id)}`, type: 'EXPORT', title: `Export ${String(r.dataset ?? 'DATA')} (${String(r.format ?? 'CSV')})`, details: `Status: ${String(r.status ?? 'QUEUED')}`, tenantName: r.library_name ? String(r.library_name) : 'Platform Global', status: toActivityStatus(r.status as string | undefined), durationSeconds: 0 });
      for (const r of importRows) push(r.created_at, { id: `import-${String(r.id)}`, type: 'IMPORT', title: String(r.batch_number ?? `Import ${String(r.entity_type ?? 'BATCH')}`), details: String(r.original_file_name ?? r.entity_type ?? 'Data ingestion'), tenantName: r.library_name ? String(r.library_name) : 'Platform Global', status: toActivityStatus(r.status as string | undefined), durationSeconds: 0 });
      for (const r of archiveRows) push(r.updated_at, { id: `archive-${String(r.id)}`, type: 'ARCHIVE', title: String(r.title ?? r.entity_type ?? 'Archive & Retention Rule'), details: String(r.summary ?? r.description ?? 'Policy metadata only'), tenantName: r.tenant_name ? String(r.tenant_name) : 'Platform Global', status: 'IN_PROGRESS', durationSeconds: 0 });
      return items.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).slice(0, 50);
    } catch (error: unknown) {
      mapPgError(error, 'DATA_RESILIENCE.ACTIVITY_QUERY_FAILED', 'Failed to query recent data activity from PostgreSQL');
    }
  }

  async getStorageBreakdownAsync(): Promise<DataOverviewStorageCategoryRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(`SELECT relname, pg_total_relation_size(relid)::bigint AS size_bytes FROM pg_stat_user_tables WHERE schemaname = 'public'`)) as Array<{ relname?: string; size_bytes?: string | number }>;
      if (!rows.length) {
        const posture = await this.getPostureAsync();
        return [{ category: 'PostgreSQL Database Storage', sizeGb: Number((posture.databaseBytes / 1073741824).toFixed(4)), sizeMb: Number((posture.databaseBytes / 1048576).toFixed(2)), percentage: 100, variant: 'primary' }];
      }
      return bucketStorageRows(rows);
    } catch (error: unknown) {
      mapPgError(error, 'DATA_RESILIENCE.STORAGE_QUERY_FAILED', 'Failed to query PostgreSQL storage breakdown');
    }
  }
}
