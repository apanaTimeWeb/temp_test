// RESPONSIBILITY: Row mappers, RETURNING unwrap, safe error sanitizers, and PG error translation for data-restore-operations.
// FLOW: read/store repositories & service -> superadmin-restore-operations-helpers.ts

import {
  SuperadminRestoreOperationsConflictException,
  SuperadminRestoreOperationsInternalException,
  SuperadminRestoreOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import type {
  BackupSnapshotRow,
  BackupSnapshotViewRecord,
  RestoreDrillViewRecord,
  RestoreJobRecord,
  RestoreOperationRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-types/superadmin-restore-operations.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED_VERIFY_ERRORS = new Set([
  'RESTORE.OPERATIONS.PG_RESTORE_MISSING',
  'RESTORE.OPERATIONS.BACKUP_PATH_INVALID',
]);

export function unwrapReturningRows<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length === 2 && Array.isArray(raw[0]) && typeof raw[1] === 'number') return raw[0] as T[];
  return raw as T[];
}

export function sanitizeVerifyError(error: unknown): string {
  const resp = error && typeof error === 'object' && 'getResponse' in error && typeof (error as { getResponse: () => unknown }).getResponse === 'function'
    ? (error as { getResponse: () => unknown }).getResponse()
    : null;
  const code = resp && typeof resp === 'object' && 'errorCode' in resp ? String((resp as { errorCode?: unknown }).errorCode ?? '').trim() : '';
  if (ALLOWED_VERIFY_ERRORS.has(code)) return code;
  const msg = error instanceof Error ? error.message.trim() : '';
  return ALLOWED_VERIFY_ERRORS.has(msg) ? msg : 'Backup dump verification failed on disk.';
}

export function formatRestoreZodIssues(error: { issues?: ReadonlyArray<{ path?: ReadonlyArray<PropertyKey>; message?: string }> }): string {
  const parts = (error.issues ?? []).slice(0, 5).map((issue) => {
    const field = (issue.path ?? []).map(String).filter(Boolean).join('.');
    return field ? `${field}: ${issue.message ?? 'Invalid value'}` : (issue.message ?? 'Invalid value');
  });
  return parts.length > 0 ? parts.join('; ') : 'Invalid restore operations payload.';
}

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

export function mapPgError(error: unknown, fallbackCode: string, fallbackMessage: string): never {
  if (
    error instanceof SuperadminRestoreOperationsInternalException ||
    error instanceof SuperadminRestoreOperationsConflictException ||
    error instanceof SuperadminRestoreOperationsValidationException
  ) throw error;
  const errObj = error as { code?: unknown; driverError?: { code?: unknown } } | null;
  const pgCode = errObj?.code ?? errObj?.driverError?.code;
  if (pgCode === '23505') throw new SuperadminRestoreOperationsConflictException('RESTORE.OPERATIONS.DUPLICATE_KEY', 'A restore operation record with the same ID already exists.');
  if (pgCode === '22P02') throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.INVALID_INPUT_SYNTAX', 'Invalid identifier or value syntax for restore operations query.');
  throw new SuperadminRestoreOperationsInternalException(fallbackCode, fallbackMessage);
}

export function mapOperationRow(row: RestoreOperationRow): RestoreJobRecord {
  return {
    id: row.id, snapshotId: row.snapshot_id, targetLibraryId: row.target_library_id,
    operationType: row.operation_type, status: row.status, reason: row.reason,
    actorId: row.actor_id, checksumVerified: Boolean(row.checksum_verified),
    createdAt: toNullableIso(row.created_at) ?? String(row.created_at ?? ''),
  };
}

export function mapSnapshotRow(row: BackupSnapshotRow): BackupSnapshotViewRecord {
  const rawScope = String(row.scope ?? 'FULL').toUpperCase();
  const isTenant = ['TENANT_ISOLATED', 'TENANT', 'TENANT_SPECIFIC', 'TENANT_DATABASE', 'TENANT_DATABASE_ONLY', 'TENANT_SNAPSHOT', 'TENANT_DATABASES'].includes(rawScope);
  const scope: BackupSnapshotViewRecord['scope'] = rawScope === 'INCREMENTAL' ? 'INCREMENTAL' : isTenant ? 'TENANT_ISOLATED' : 'FULL';
  const createdAt = toNullableIso(row.created_at) ?? toNullableIso(row.updated_at) ?? '';
  const createdMs = createdAt ? Date.parse(createdAt) : NaN;
  const retentionExpiresAt =
    typeof row.retention_expires_at === 'string' && row.retention_expires_at
      ? row.retention_expires_at
      : Number.isFinite(createdMs) ? new Date(createdMs + 30 * 24 * 60 * 60 * 1000).toISOString() : '';
  const isVerified = Boolean(row.restore_checksum_verified) || row.verification_status === 'VERIFIED';
  const rawAlgo = String(row.encryption_algorithm ?? 'NONE').toUpperCase();
  const encryptionAlgorithm: BackupSnapshotViewRecord['encryptionAlgorithm'] =
    rawAlgo === 'CHACHA20-POLY1305' ? 'CHACHA20-POLY1305' : rawAlgo === 'AES-GCM-256' || rawAlgo === 'AES_256_GCM' ? 'AES-GCM-256' : 'NONE';
  return {
    id: row.id,
    snapshotNumber: row.snapshot_number || row.name || `SNP-${row.id.slice(0, 8).toUpperCase()}`,
    scope,
    tenantId: typeof row.library_id === 'string' ? row.library_id : null,
    tenantName: row.library_name ?? (typeof row.target_library_name === 'string' ? row.target_library_name : null),
    createdAt, sizeBytes: Number(row.size_bytes ?? 0),
    sha256Checksum: typeof row.sha256_checksum === 'string' ? row.sha256_checksum : '',
    encryptionAlgorithm, storageLocation: row.storage_location || '—',
    verificationStatus: isVerified ? 'VERIFIED' : row.status === 'FAILED' || row.verification_status === 'FAILED' ? 'FAILED' : 'UNTESTED',
    lastDrillAt: toNullableIso(row.last_drill_at), retentionExpiresAt,
    metadata: { totalRecords: Number(row.total_records ?? 0), databaseVersion: row.database_version || 'PostgreSQL', schemaMigrationVersion: row.schema_migration_version || '—' },
  };
}

export function mapDrillRow(row: RestoreJobRecord): RestoreDrillViewRecord {
  const passed = row.status === 'COMPLETED' && row.checksumVerified;
  const verificationOnly = row.status === 'VERIFIED_READY';
  return {
    id: row.id, snapshotId: row.snapshotId, snapshotNumber: `SNP-${row.snapshotId.slice(0, 8).toUpperCase()}`,
    executedAt: row.createdAt, durationSeconds: 0,
    status: passed ? 'PASSED' : verificationOnly ? 'VERIFICATION_ONLY' : row.status === 'FAILED' ? 'FAILED' : 'RUNNING',
    simulatedRtoMinutes: null, checksumMatch: row.checksumVerified, tenantIsolationPass: false,
    notes: row.reason, operatorId: row.actorId,
  };
}
