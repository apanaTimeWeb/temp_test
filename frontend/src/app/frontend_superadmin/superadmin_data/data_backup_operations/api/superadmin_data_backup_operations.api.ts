// api/superadmin_data_backup_operations.api.ts
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_API } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/config/superadmin_data_backup_operations.url_config';
import {
  SuperadminBackupScheduleRecordSchema,
  SuperadminBackupScheduleSchema,
  SuperadminFullBackupResponseSchema,
  SuperadminFullPlatformBackupRequestSchema,
  type SuperadminBackupScheduleFormValues,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';
import type {
  SuperadminBackupSchedule,
  SuperadminFullPlatformBackupRequest,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';

function unwrapPayloadObject(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  if ('success' in rec && rec.success === false) return null;
  if ('data' in rec && rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) {
    return rec.data as Record<string, unknown>;
  }
  return rec;
}

function normalizeScope(scope: string): SuperadminBackupSchedule['scope'] {
  if (scope === 'TENANT_DATABASES' || scope === 'TENANT_SNAPSHOT') return 'TENANT_DATABASES';
  if (scope === 'BINARY_BLOBS') return 'BINARY_BLOBS';
  return 'FULL_PLATFORM';
}

function normalizeStorageTarget(target: string): SuperadminBackupSchedule['storageTarget'] {
  if (target === 'PRIMARY_ONLY') return 'PRIMARY_ONLY';
  if (target === 'GLACIER_ARCHIVE') return 'GLACIER_ARCHIVE';
  return 'DUAL_REGION';
}

function normalizeBackupSchedule(raw: Record<string, unknown>): SuperadminBackupSchedule {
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
    storageTarget: normalizeStorageTarget(parsed.storageTarget),
    retentionDays: parsed.retentionDays,
    encryptionStandard: parsed.encryptionStandard,
    isActive: resolvedActive,
    lastRunTimestamp: parsed.lastRunTimestamp ?? parsed.createdAt ?? '—',
    lastRunStatus: parsed.lastRunStatus ?? 'SUCCESS',
    nextRunTimestamp: parsed.nextRunTimestamp ?? 'Scheduled',
  };
}

export async function fetchSuperadminBackupSchedules(): Promise<ApiResponse<SuperadminBackupSchedule[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.getSchedules);
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: boolean }).success === false) {
    return res as ApiResponse<SuperadminBackupSchedule[]>;
  }
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeBackupSchedule((item ?? {}) as Record<string, unknown>)),
    };
  }
  if (res && typeof res === 'object' && 'data' in res && Array.isArray((res as { data?: unknown }).data)) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: ((res as { data: unknown[] }).data).map((item) => normalizeBackupSchedule((item ?? {}) as Record<string, unknown>)),
    };
  }
  throw new Error('Unexpected response from backup schedules endpoint');
}

export async function createSuperadminBackupSchedule(
  payload: SuperadminBackupScheduleFormValues,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  const validated = SuperadminBackupScheduleSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.createSchedule, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      name: validated.name,
      frequency: validated.frequency,
      cronExpression: validated.cronExpression,
      scope: validated.scope,
      storageTarget: validated.storageTarget,
      retentionDays: validated.retentionDays,
      encryptionStandard: validated.encryptionStandard,
      enabled: validated.isActive,
      isActive: validated.isActive,
    }),
  });
  const obj = unwrapPayloadObject(res);
  if (obj && 'id' in obj) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: normalizeBackupSchedule(obj),
    };
  }
  throw new Error((res as { message?: string })?.message || 'Unexpected response from create backup schedule endpoint');
}

export async function updateSuperadminBackupSchedule(
  id: string,
  payload: SuperadminBackupScheduleFormValues,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  const validated = SuperadminBackupScheduleSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.updateSchedule(id), {
    method: 'PATCH',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      name: validated.name,
      frequency: validated.frequency,
      cronExpression: validated.cronExpression,
      scope: validated.scope,
      storageTarget: validated.storageTarget,
      retentionDays: validated.retentionDays,
      encryptionStandard: validated.encryptionStandard,
      enabled: validated.isActive,
      isActive: validated.isActive,
    }),
  });
  const obj = unwrapPayloadObject(res);
  if (obj && 'id' in obj) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: normalizeBackupSchedule(obj),
    };
  }
  throw new Error((res as { message?: string })?.message || 'Failed to update backup schedule');
}

export async function toggleSuperadminBackupScheduleStatus(
  id: string,
  isActive: boolean,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.toggleScheduleStatus(id), {
    method: 'PATCH',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ isActive }),
  });
  const obj = unwrapPayloadObject(res);
  if (obj && ('id' in obj || 'scheduleId' in obj)) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: normalizeBackupSchedule({ ...obj, id: obj.id ?? obj.scheduleId }),
    };
  }
  throw new Error((res as { message?: string })?.message || 'Failed to toggle backup schedule status');
}

export async function triggerSuperadminFullPlatformBackup(
  payload: SuperadminFullPlatformBackupRequest,
  idempotencyKey: string,
): Promise<ApiResponse<{ snapshotId: string; status: string; estimatedCompletionTime: string }>> {
  const validated = SuperadminFullPlatformBackupRequestSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.triggerFullPlatformBackup, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      snapshotLabel: validated.snapshotLabel,
      scope: validated.scope,
      dualCloudSync: validated.dualCloudSync,
      includeAuditLogs: validated.includeAuditLogs,
      reason: validated.reason,
    }),
  });
  const obj = unwrapPayloadObject(res);
  if (obj) {
    const parsed = SuperadminFullBackupResponseSchema.parse(obj);
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: {
        snapshotId: parsed.snapshotId ?? parsed.id ?? idempotencyKey,
        status: parsed.status,
        estimatedCompletionTime: parsed.estimatedCompletionTime,
      },
    };
  }
  throw new Error((res as { message?: string })?.message || 'Failed to trigger full platform backup');
}
