// RESPONSIBILITY: Pure mapping, timestamp, UUID, exact-100% storage bucketing, and PG error helpers for data-overview (Rule 75 <= 120L).
// FLOW: read/write repositories -> superadmin-data-resilience-helpers.ts

import {
  SuperadminDataResilienceConflictException,
  SuperadminDataResilienceInternalException,
  SuperadminDataResilienceValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import type {
  DataOverviewActivityRecord, DataOverviewMetricsRecord, DataOverviewStorageCategoryRecord, DataResiliencePostureRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-types/superadmin-data-resilience.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function toNullableUuid(value: string | null | undefined): string | null {
  const trimmed = value ? String(value).trim() : '';
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

export function toNullableIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function toActivityStatus(raw: string | undefined): DataOverviewActivityRecord['status'] {
  const s = String(raw ?? 'IN_PROGRESS').toUpperCase();
  if (s === 'FAILED' || s === 'CANCELLED') return 'FAILED';
  if (['QUEUED', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'RUNNING', 'VALIDATING', 'COMMITTING', 'QUEUED_UNARCHIVE'].includes(s)) return 'IN_PROGRESS';
  return 'SUCCESS';
}

export function mapPgError(error: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (error instanceof SuperadminDataResilienceInternalException || error instanceof SuperadminDataResilienceConflictException || error instanceof SuperadminDataResilienceValidationException) throw error;
  const pgCode = (error as { code?: unknown; driverError?: { code?: unknown } } | null)?.code
    ?? (error as { driverError?: { code?: unknown } } | null)?.driverError?.code;
  if (pgCode === '23505') throw new SuperadminDataResilienceConflictException('DATA_RESILIENCE.DUPLICATE_KEY', 'A record with the same unique identifier already exists.');
  if (pgCode === '22P02') throw new SuperadminDataResilienceValidationException('DATA_RESILIENCE.INVALID_INPUT_SYNTAX', 'Invalid identifier or value syntax for data overview query.');
  throw new SuperadminDataResilienceInternalException(fallbackMessage, fallbackCode);
}
export function unwrapReturningRows<T>(result: unknown): T[] {
  if (!Array.isArray(result)) return [];
  if (result.length === 2 && Array.isArray(result[0]) && typeof result[1] === 'number') return result[0] as T[];
  return result as T[];
}
const KNOWN_BACKUP_CODES = new Set(['DATA_RESILIENCE.PG_DUMP_MISSING', 'DATA_RESILIENCE.PG_RESTORE_MISSING', 'DATA_RESILIENCE.DB_CONFIG_MISSING', 'DATA_RESILIENCE.BACKUP_PATH_INVALID']);
export function sanitizeBackupEngineError(error: unknown): string {
  const msg = error instanceof Error ? error.message.trim() : '';
  return KNOWN_BACKUP_CODES.has(msg) ? msg : 'Local pg_dump execution failed';
}
export function formatResilienceZodIssues(error: { readonly issues: ReadonlyArray<{ readonly path: readonly PropertyKey[]; readonly message: string }> }): string {
  return error.issues.map((i) => (i.path.length > 0 ? `${i.path.map(String).join('.')}: ${i.message}` : i.message)).join('; ');
}

export function resolveConfiguredQuotaGb(): number | null {
  const num = Number(process.env.DB_STORAGE_QUOTA_GB?.trim() ?? '');
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function computeOverviewMetrics(
  posture: DataResiliencePostureRecord,
  b: { schedules_cnt?: number; completed_snapshots_cnt?: number; queued_snapshots_cnt?: number; failed_cnt?: number; last_backup_at?: string | Date | null },
  r: { last_drill_at?: string | Date | null; passed_drills_cnt?: number; failed_drills_cnt?: number },
): DataOverviewMetricsRecord {
  const schedulesCnt = Number(b.schedules_cnt ?? 0);
  const completedCnt = Number(b.completed_snapshots_cnt ?? 0);
  const queuedCnt = Number(b.queued_snapshots_cnt ?? 0);
  const failedBackups = Number(b.failed_cnt ?? 0);
  const passedDrills = Number(r.passed_drills_cnt ?? 0);
  const failedDrills = Number(r.failed_drills_cnt ?? 0);
  const rpoCompliant = completedCnt > 0 && posture.rpoMinutes !== null && posture.rpoMinutes <= 60;
  let drScore = 0;
  if (completedCnt > 0) drScore += 35;
  if (rpoCompliant) drScore += 20;
  if (passedDrills > 0 && failedDrills === 0) drScore += 25;
  if (schedulesCnt > 0) drScore += 10;
  if (posture.replicaCount > 0) drScore += 10;
  drScore = Math.max(0, Math.min(100, drScore - Math.min(30, failedBackups * 10 + failedDrills * 10)));
  const replicationHealth: DataOverviewMetricsRecord['replicationHealth'] =
    failedBackups > 2 ? 'FAILED' : failedBackups > 0 || (completedCnt > 0 && !rpoCompliant) ? 'DEGRADED' : posture.replicaCount > 0 ? 'OPTIMAL' : 'SINGLE_NODE';
  const tenantIsolationIntegrity: DataOverviewMetricsRecord['tenantIsolationIntegrity'] =
    failedDrills > 0 ? 'ATTENTION_REQUIRED' : passedDrills > 0 ? 'VERIFIED' : 'NOT_VERIFIED';
  return {
    platformDrScore: drScore, activeSchedulesCount: schedulesCnt, totalSnapshotsCount: completedCnt, queuedSnapshotsCount: queuedCnt,
    totalStorageUsedGb: Number((posture.databaseBytes / 1073741824).toFixed(4)), totalStorageUsedMb: Number((posture.databaseBytes / 1048576).toFixed(2)),
    storageQuotaGb: resolveConfiguredQuotaGb(), lastBackupTimestamp: toNullableIso(b.last_backup_at), lastRestoreDrillTimestamp: toNullableIso(r.last_drill_at),
    replicationHealth, tenantIsolationIntegrity, replicaCount: posture.replicaCount, databaseVersion: posture.databaseVersion,
    backupEngineAvailable: posture.backupEngineAvailable, encryptionActive: false,
  };
}

export function bucketStorageRows(rows: ReadonlyArray<{ relname?: string; size_bytes?: string | number }>): DataOverviewStorageCategoryRecord[] {
  const buckets = [
    { category: 'Core & Tenant Tables', bytes: 0, variant: 'primary' as const },
    { category: 'Audit & Telemetry Logs', bytes: 0, variant: 'info' as const },
    { category: 'Backups & Archives', bytes: 0, variant: 'success' as const },
    { category: 'Import & Export Staging', bytes: 0, variant: 'warning' as const },
  ];
  for (const row of rows) {
    const n = String(row.relname ?? '').toLowerCase();
    const bytes = Math.max(0, Number(row.size_bytes ?? 0));
    if (n.includes('audit') || n.includes('outbox') || n.includes('login_attempt')) buckets[1].bytes += bytes;
    else if (n.includes('backup') || n.includes('restore') || n.includes('archive')) buckets[2].bytes += bytes;
    else if (n.includes('import') || n.includes('export')) buckets[3].bytes += bytes;
    else buckets[0].bytes += bytes;
  }
  const totalBytes = Math.max(1, buckets.reduce((sum, b) => sum + b.bytes, 0));
  const items = buckets.map((b) => ({
    category: b.category, sizeGb: Number((b.bytes / 1073741824).toFixed(4)),
    sizeMb: Number((b.bytes / 1048576).toFixed(2)), percentage: Math.round((b.bytes / totalBytes) * 100), variant: b.variant,
  }));
  const diff = 100 - items.reduce((sum, i) => sum + i.percentage, 0);
  if (diff !== 0) {
    const maxIdx = items.reduce((best, item, idx, arr) => (item.sizeMb > arr[best].sizeMb ? idx : best), 0);
    items[maxIdx].percentage = Math.max(0, Math.min(100, items[maxIdx].percentage + diff));
  }
  return items;
}
