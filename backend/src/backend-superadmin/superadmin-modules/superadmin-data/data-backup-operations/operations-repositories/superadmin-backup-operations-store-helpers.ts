// RESPONSIBILITY: Shared types, column constants, row mapper, and PG error helper for backup-operations repository (Rule 75 split).
// FLOW: SuperadminBackupOperationsStoreRepository -> store-helpers -> typed BackupOperationRecord

import type {
  SuperadminBackupScope,
  SuperadminBackupStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';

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
  readonly snapshotNumber?: string;
  readonly verificationStatus?: string;
  readonly sizeBytes?: number;
  readonly sha256Checksum?: string;
  readonly storageLocation?: string;
  readonly totalRecords?: number;
  readonly durationSeconds?: number;
  readonly encryptionMode?: string;
  readonly databaseVersion?: string;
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

export interface BackupOperationListFilter {
  kind?: 'EXECUTION' | 'SCHEDULE';
  scope?: SuperadminBackupScope;
  status?: SuperadminBackupStatus;
  libraryId?: string;
}

export type QueryRunnerExecutor = { query: (sql: string, params?: unknown[]) => Promise<unknown[]> };

export const BACKUP_OP_SELECT_COLUMNS =
  'id, kind, name, frequency, cron_expression, enabled, is_active, scope, storage_target, retention_days, encryption_standard, library_id, snapshot_label, dual_cloud_sync, include_audit_logs, reason, snapshot_number, verification_status, size_bytes, sha256_checksum, storage_location, total_records, duration_seconds, encryption_mode, database_version, last_run_timestamp, last_run_status, next_run_timestamp, status, created_at, updated_at';

export interface BackupOperationRow {
  readonly id: string;
  readonly kind: BackupOperationRecord['kind'] | null;
  readonly name: string | null;
  readonly frequency: string | null;
  readonly cron_expression: string | null;
  readonly enabled: boolean | null;
  readonly is_active: boolean | null;
  readonly scope: string;
  readonly storage_target: string | null;
  readonly retention_days: number | null;
  readonly encryption_standard: string | null;
  readonly library_id: string | null;
  readonly snapshot_label: string | null;
  readonly dual_cloud_sync: boolean | null;
  readonly include_audit_logs: boolean | null;
  readonly reason: string | null;
  readonly snapshot_number: string | null;
  readonly verification_status: string | null;
  readonly size_bytes: string | number | null;
  readonly sha256_checksum: string | null;
  readonly storage_location: string | null;
  readonly total_records: number | null;
  readonly duration_seconds: number | null;
  readonly encryption_mode: string | null;
  readonly database_version: string | null;
  readonly last_run_timestamp: string | null;
  readonly last_run_status: string | null;
  readonly next_run_timestamp: string | null;
  readonly status: string;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeUuidOrNull(value?: string | null): string | null {
  return value && UUID_REGEX.test(value.trim()) ? value.trim() : null;
}

export function getPgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const direct = (error as { code?: unknown }).code;
  if (typeof direct === 'string') return direct;
  const driver = (error as { driverError?: { code?: unknown } }).driverError?.code;
  return typeof driver === 'string' ? driver : undefined;
}

/** Unwraps TypeORM/pg RETURNING results whether returned as `rows[]` or `[rows[], rowCount]`. */
export function unwrapReturningRows<T>(result: unknown): T[] {
  if (!Array.isArray(result)) return [];
  if (result.length === 2 && Array.isArray(result[0]) && typeof result[1] === 'number') {
    return result[0] as T[];
  }
  return result as T[];
}

const KNOWN_BACKUP_EXEC_CODES = new Set([
  'BACKUP.OPERATIONS.PG_DUMP_MISSING',
  'BACKUP.OPERATIONS.PG_RESTORE_MISSING',
  'BACKUP.OPERATIONS.DB_CONFIG_MISSING',
  'BACKUP.OPERATIONS.BACKUP_PATH_INVALID',
]);

/** Prevents leaking pg_dump paths, hostnames, ports, or CLI args to audit logs or HTTP 500 responses. */
export function sanitizeBackupExecutionError(error: unknown): string {
  const msg = error instanceof Error ? error.message.trim() : '';
  return KNOWN_BACKUP_EXEC_CODES.has(msg) ? msg : 'Local pg_dump execution failed';
}

export function mapBackupOpRow(row: BackupOperationRow): BackupOperationRecord {
  return {
    id: row.id,
    ...(row.kind != null ? { kind: row.kind } : {}),
    ...(row.name != null ? { name: row.name } : {}),
    ...(row.frequency != null ? { frequency: row.frequency } : {}),
    ...(row.cron_expression != null ? { cronExpression: row.cron_expression } : {}),
    ...(row.enabled != null ? { enabled: Boolean(row.enabled) } : {}),
    ...(row.is_active != null ? { isActive: Boolean(row.is_active) } : {}),
    scope: row.scope,
    ...(row.storage_target != null ? { storageTarget: row.storage_target } : {}),
    ...(row.retention_days != null ? { retentionDays: Number(row.retention_days) } : {}),
    ...(row.encryption_standard != null ? { encryptionStandard: row.encryption_standard } : {}),
    ...(row.library_id != null ? { libraryId: row.library_id } : {}),
    ...(row.snapshot_label != null ? { snapshotLabel: row.snapshot_label } : {}),
    ...(row.dual_cloud_sync != null ? { dualCloudSync: Boolean(row.dual_cloud_sync) } : {}),
    ...(row.include_audit_logs != null ? { includeAuditLogs: Boolean(row.include_audit_logs) } : {}),
    ...(row.reason != null ? { reason: row.reason } : {}),
    ...(row.snapshot_number != null ? { snapshotNumber: row.snapshot_number } : {}),
    ...(row.verification_status != null ? { verificationStatus: row.verification_status } : {}),
    ...(row.size_bytes != null ? { sizeBytes: Number(row.size_bytes) } : {}),
    ...(row.sha256_checksum != null ? { sha256Checksum: row.sha256_checksum } : {}),
    ...(row.storage_location != null ? { storageLocation: row.storage_location } : {}),
    ...(row.total_records != null ? { totalRecords: Number(row.total_records) } : {}),
    ...(row.duration_seconds != null ? { durationSeconds: Number(row.duration_seconds) } : {}),
    ...(row.encryption_mode != null ? { encryptionMode: row.encryption_mode } : {}),
    ...(row.database_version != null ? { databaseVersion: row.database_version } : {}),
    ...(row.last_run_timestamp != null ? { lastRunTimestamp: row.last_run_timestamp } : {}),
    ...(row.last_run_status != null ? { lastRunStatus: row.last_run_status } : {}),
    ...(row.next_run_timestamp != null ? { nextRunTimestamp: row.next_run_timestamp } : {}),
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
