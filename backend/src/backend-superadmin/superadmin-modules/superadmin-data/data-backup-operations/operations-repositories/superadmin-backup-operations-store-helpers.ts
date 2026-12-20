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
  'id, kind, name, frequency, cron_expression, enabled, is_active, scope, storage_target, retention_days, encryption_standard, library_id, snapshot_label, dual_cloud_sync, include_audit_logs, reason, last_run_timestamp, last_run_status, next_run_timestamp, status, created_at, updated_at';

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
    ...(row.last_run_timestamp != null ? { lastRunTimestamp: row.last_run_timestamp } : {}),
    ...(row.last_run_status != null ? { lastRunStatus: row.last_run_status } : {}),
    ...(row.next_run_timestamp != null ? { nextRunTimestamp: row.next_run_timestamp } : {}),
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
