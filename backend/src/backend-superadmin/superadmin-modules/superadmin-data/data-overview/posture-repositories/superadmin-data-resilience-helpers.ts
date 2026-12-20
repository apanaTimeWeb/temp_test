// RESPONSIBILITY: Pure mapping, timestamp, UUID, storage bucketing, and PG error translation helpers for data-overview repositories.
// FLOW: read/write repositories -> superadmin-data-resilience-helpers.ts

import {
  SuperadminDataResilienceConflictException,
  SuperadminDataResilienceInternalException,
  SuperadminDataResilienceValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import type {
  DataOverviewActivityRecord,
  DataOverviewMetricsRecord,
  DataOverviewStorageCategoryRecord,
  DataResiliencePostureRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-types/superadmin-data-resilience.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function toNullableUuid(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export function toNullableIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function toActivityStatus(raw: string | undefined): DataOverviewActivityRecord['status'] {
  const s = String(raw ?? 'SUCCESS').toUpperCase();
  if (s === 'FAILED' || s === 'CANCELLED') return 'FAILED';
  if (['QUEUED', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'RUNNING', 'VALIDATING', 'COMMITTING'].includes(s)) {
    return 'IN_PROGRESS';
  }
  return 'SUCCESS';
}

export function mapPgError(error: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (
    error instanceof SuperadminDataResilienceInternalException ||
    error instanceof SuperadminDataResilienceConflictException ||
    error instanceof SuperadminDataResilienceValidationException
  ) {
    throw error;
  }
  const pgCode =
    (error as { code?: unknown; driverError?: { code?: unknown } } | null)?.code ??
    (error as { driverError?: { code?: unknown } } | null)?.driverError?.code;
  if (pgCode === '23505') {
    throw new SuperadminDataResilienceConflictException('DATA_RESILIENCE.DUPLICATE_KEY', 'A record with the same unique identifier already exists.');
  }
  if (pgCode === '22P02') {
    throw new SuperadminDataResilienceValidationException('DATA_RESILIENCE.INVALID_INPUT_SYNTAX', 'Invalid identifier or value syntax for data overview query.');
  }
  throw new SuperadminDataResilienceInternalException(fallbackMessage, fallbackCode);
}

export function computeOverviewMetrics(
  posture: DataResiliencePostureRecord,
  b: { schedules_cnt?: number; snapshots_cnt?: number; failed_cnt?: number; last_backup_at?: string | Date | null },
  r: { last_drill_at?: string | Date | null; failed_drills_cnt?: number },
): DataOverviewMetricsRecord {
  const schedulesCnt = Number(b.schedules_cnt ?? 0);
  const snapshotsCnt = Number(b.snapshots_cnt ?? 0);
  const failedBackups = Number(b.failed_cnt ?? 0);
  const failedDrills = Number(r.failed_drills_cnt ?? 0);
  const rpoCompliant = snapshotsCnt > 0 && posture.rpoMinutes <= 60;
  let drScore = 100;
  if (snapshotsCnt === 0) drScore -= 10;
  if (schedulesCnt === 0) drScore -= 5;
  if (!rpoCompliant) drScore -= 15;
  drScore = Math.max(0, Math.min(100, drScore - Math.min(30, failedBackups * 5 + failedDrills * 10)));
  return {
    platformDrScore: drScore,
    activeSchedulesCount: schedulesCnt,
    totalSnapshotsCount: snapshotsCnt,
    totalStorageUsedGb: Number((posture.databaseBytes / (1024 * 1024 * 1024)).toFixed(3)),
    storageQuotaGb: 100,
    lastBackupTimestamp: toNullableIso(b.last_backup_at),
    lastRestoreDrillTimestamp: toNullableIso(r.last_drill_at),
    replicationHealth: failedBackups > 2 ? 'FAILED' : failedBackups > 0 || !rpoCompliant ? 'DEGRADED' : 'OPTIMAL',
    tenantIsolationIntegrity: failedDrills > 0 ? 'ATTENTION_REQUIRED' : 'VERIFIED_100_PERCENT',
  };
}

export function bucketStorageRows(rows: ReadonlyArray<{ relname?: string; size_bytes?: string | number }>): DataOverviewStorageCategoryRecord[] {
  let coreBytes = 0;
  let auditBytes = 0;
  let backupArchiveBytes = 0;
  let transferBytes = 0;
  for (const row of rows) {
    const name = String(row.relname ?? '').toLowerCase();
    const bytes = Math.max(0, Number(row.size_bytes ?? 0));
    if (name.includes('audit') || name.includes('outbox') || name.includes('login_attempt')) auditBytes += bytes;
    else if (name.includes('backup') || name.includes('restore') || name.includes('archive')) backupArchiveBytes += bytes;
    else if (name.includes('import') || name.includes('export')) transferBytes += bytes;
    else coreBytes += bytes;
  }
  const totalBytes = Math.max(1, coreBytes + auditBytes + backupArchiveBytes + transferBytes);
  const toGb = (bytes: number) => Number((bytes / (1024 * 1024 * 1024)).toFixed(3));
  const toPct = (bytes: number) => Math.round((bytes / totalBytes) * 100);
  return [
    { category: 'Core & Tenant Tables', sizeGb: toGb(coreBytes), percentage: toPct(coreBytes), variant: 'primary' },
    { category: 'Audit & Telemetry Logs', sizeGb: toGb(auditBytes), percentage: toPct(auditBytes), variant: 'info' },
    { category: 'Backups & Archives', sizeGb: toGb(backupArchiveBytes), percentage: toPct(backupArchiveBytes), variant: 'success' },
    { category: 'Import & Export Staging', sizeGb: toGb(transferBytes), percentage: toPct(transferBytes), variant: 'warning' },
  ];
}
