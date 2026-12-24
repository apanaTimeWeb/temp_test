// RESPONSIBILITY: Leaf-local envelope unwrappers and schedule normalizers for data_backup_operations.
// FLOW: superadmin_data_backup_operations.api.ts -> SuperadminDataBackupOperationsNormalizers -> typed records

import { SuperadminBackupScheduleRecordSchema } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';
import type { SuperadminBackupSchedule } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';

export function extractBackupOperationsArray(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object') return null;
  const envelope = raw as Record<string, unknown>;
  if ('data' in envelope) {
    const data = envelope.data;
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      const inner = data as Record<string, unknown>;
      if (Array.isArray(inner.items)) return inner.items;
      if (Array.isArray(inner.data)) return inner.data;
    }
  }
  if (Array.isArray(envelope.items)) return envelope.items;
  return null;
}

export function unwrapBackupPayloadObject(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if ('success' in rec && rec.success === false) return null;
  if ('data' in rec && rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) {
    return rec.data as Record<string, unknown>;
  }
  return rec;
}

function normalizeScope(scope: string): SuperadminBackupSchedule['scope'] {
  if (scope === 'TENANT_SNAPSHOT') return 'TENANT_SNAPSHOT';
  if (scope === 'TENANT_DATABASES') return 'TENANT_DATABASES';
  if (scope === 'BINARY_BLOBS') return 'BINARY_BLOBS';
  return 'FULL_PLATFORM';
}

function normalizeStorageTarget(target: string): SuperadminBackupSchedule['storageTarget'] {
  if (target === 'LOCAL_DISK') return 'LOCAL_DISK';
  if (target === 'PRIMARY_ONLY') return 'PRIMARY_ONLY';
  if (target === 'GLACIER_ARCHIVE') return 'GLACIER_ARCHIVE';
  return 'DUAL_REGION';
}

export function normalizeBackupSchedule(raw: Record<string, unknown>): SuperadminBackupSchedule {
  const parsed = SuperadminBackupScheduleRecordSchema.parse(raw);
  const resolvedActive =
    typeof parsed.isActive === 'boolean'
      ? parsed.isActive
      : typeof parsed.enabled === 'boolean'
      ? parsed.enabled
      : parsed.status !== 'PAUSED';
  return {
    id: parsed.id,
    name: parsed.name ?? 'Platform Backup',
    frequency: parsed.frequency,
    cronExpression: parsed.cronExpression,
    scope: normalizeScope(parsed.scope),
    ...(parsed.libraryId ? { libraryId: parsed.libraryId } : {}),
    storageTarget: normalizeStorageTarget(parsed.storageTarget),
    retentionDays: parsed.retentionDays,
    encryptionStandard: parsed.encryptionStandard,
    isActive: resolvedActive,
    lastRunTimestamp: parsed.lastRunTimestamp ?? parsed.createdAt ?? '—',
    lastRunStatus: parsed.lastRunStatus ?? 'SUCCESS',
    nextRunTimestamp: parsed.nextRunTimestamp ?? 'Scheduled',
  };
}
