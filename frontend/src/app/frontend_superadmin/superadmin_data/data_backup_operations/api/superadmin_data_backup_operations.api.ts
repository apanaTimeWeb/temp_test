// api/superadmin_data_backup_operations.api.ts
import { apiFetch, apiFetchBlob, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_API } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/config/superadmin_data_backup_operations.url_config';
import {
  SuperadminBackupScheduleSchema,
  SuperadminFullBackupResponseSchema,
  SuperadminFullPlatformBackupRequestSchema,
  type SuperadminBackupScheduleFormValues,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';
import type {
  SuperadminBackupLibraryOption,
  SuperadminBackupSchedule,
  SuperadminFullPlatformBackupRequest,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';
import {
  extractBackupOperationsArray,
  normalizeBackupSchedule,
  unwrapBackupPayloadObject,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/utils/SuperadminDataBackupOperationsNormalizers';
import { BackupOperationsRequestError } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/utils/SuperadminDataBackupOperationsError';

const UNSAFE_API_MSG_RE = /postgres|sql|syntax|stack|exception|at\s+\w+|econnrefused|timeout\s+of/i;
function safeApiError(res: unknown, fallback: string): string {
  const msg = res && typeof res === 'object' ? (res as { message?: unknown }).message : undefined;
  return typeof msg === 'string' && msg.trim() && msg.trim().length <= 180 && !UNSAFE_API_MSG_RE.test(msg) ? msg.trim() : fallback;
}

function toRequestError(res: unknown, fallback: string): BackupOperationsRequestError {
  const meta = res && typeof res === 'object' ? (res as { statusCode?: number; errorCode?: string }) : {};
  return new BackupOperationsRequestError(safeApiError(res, fallback), meta.statusCode, meta.errorCode);
}

function buildScheduleBody(payload: SuperadminBackupScheduleFormValues): string {
  const v = SuperadminBackupScheduleSchema.parse(payload);
  return JSON.stringify({
    name: v.name,
    frequency: v.frequency,
    cronExpression: v.cronExpression,
    scope: v.scope,
    ...(v.scope === 'TENANT_SNAPSHOT' && v.libraryId ? { libraryId: v.libraryId } : {}),
    storageTarget: v.storageTarget,
    retentionDays: v.retentionDays,
    encryptionStandard: v.encryptionStandard,
    enabled: v.isActive,
    isActive: v.isActive,
  });
}

function buildJsonHeaders(idempotencyKey: string): Record<string, string> {
  return { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey };
}

export async function fetchSuperadminBackupSchedules(): Promise<ApiResponse<SuperadminBackupSchedule[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.getSchedules);
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: boolean }).success === false) {
    return res as ApiResponse<SuperadminBackupSchedule[]>;
  }
  const items = extractBackupOperationsArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((item) => normalizeBackupSchedule((item ?? {}) as Record<string, unknown>)),
    };
  }
  throw new Error('Unexpected response from backup schedules endpoint');
}

export async function createSuperadminBackupSchedule(
  payload: SuperadminBackupScheduleFormValues,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.createSchedule, {
    method: 'POST',
    idempotencyKey,
    headers: buildJsonHeaders(idempotencyKey),
    body: buildScheduleBody(payload),
  });
  const obj = unwrapBackupPayloadObject(res);
  if (obj && 'id' in obj) {
    return { ...(res as ApiResponse<unknown>), success: true, data: normalizeBackupSchedule(obj) };
  }
  throw toRequestError(res, 'Unexpected response from create backup schedule endpoint');
}

export async function updateSuperadminBackupSchedule(
  id: string,
  payload: SuperadminBackupScheduleFormValues,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.updateSchedule(id), {
    method: 'PATCH',
    idempotencyKey,
    headers: buildJsonHeaders(idempotencyKey),
    body: buildScheduleBody(payload),
  });
  const obj = unwrapBackupPayloadObject(res);
  if (obj && 'id' in obj) {
    return { ...(res as ApiResponse<unknown>), success: true, data: normalizeBackupSchedule(obj) };
  }
  throw toRequestError(res, 'Failed to update backup schedule');
}

export async function toggleSuperadminBackupScheduleStatus(
  id: string,
  isActive: boolean,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.toggleScheduleStatus(id), {
    method: 'PATCH',
    idempotencyKey,
    headers: buildJsonHeaders(idempotencyKey),
    body: JSON.stringify({ isActive }),
  });
  const obj = unwrapBackupPayloadObject(res);
  if (obj && ('id' in obj || 'scheduleId' in obj)) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: normalizeBackupSchedule({ ...obj, id: obj.id ?? obj.scheduleId }),
    };
  }
  throw toRequestError(res, 'Failed to toggle backup schedule status');
}

export async function triggerSuperadminFullPlatformBackup(
  payload: SuperadminFullPlatformBackupRequest,
  idempotencyKey: string,
): Promise<ApiResponse<{ snapshotId: string; status: string; estimatedCompletionTime: string }>> {
  const v = SuperadminFullPlatformBackupRequestSchema.parse(payload);
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.triggerFullPlatformBackup, {
    method: 'POST',
    idempotencyKey,
    headers: buildJsonHeaders(idempotencyKey),
    body: JSON.stringify({
      snapshotLabel: v.snapshotLabel,
      scope: v.scope,
      ...(v.scope === 'TENANT_SNAPSHOT' && v.libraryId ? { libraryId: v.libraryId } : {}),
      dualCloudSync: v.dualCloudSync,
      includeAuditLogs: v.includeAuditLogs,
      reason: v.reason,
    }),
  });
  const obj = unwrapBackupPayloadObject(res);
  if (obj) {
    const parsed = SuperadminFullBackupResponseSchema.parse(obj);
    const snapshotId = parsed.snapshotId ?? parsed.id;
    if (!snapshotId) {
      throw new Error('Full platform backup response missing authoritative snapshot ID');
    }
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: { snapshotId, status: parsed.status, estimatedCompletionTime: parsed.estimatedCompletionTime },
    };
  }
  throw toRequestError(res, 'Failed to trigger full platform backup');
}

export async function downloadSuperadminBackup(id: string): Promise<Blob> {
  const blob = await apiFetchBlob(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.downloadBackup(id));
  if (!blob) throw new Error('Backup dump could not be downloaded.');
  return blob;
}

export async function fetchSuperadminBackupLibraries(): Promise<ApiResponse<SuperadminBackupLibraryOption[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.getLibraries);
  const obj = unwrapBackupPayloadObject(res);
  const items = Array.isArray(obj?.items) ? obj.items : extractBackupOperationsArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items.map((r) => {
        const rec = (r ?? {}) as Record<string, unknown>;
        return { id: String(rec.id ?? ''), name: String(rec.name ?? ''), code: String(rec.code ?? '') };
      }),
    };
  }
  return res as ApiResponse<SuperadminBackupLibraryOption[]>;
}

export async function deleteSuperadminBackupSchedule(id: string, idempotencyKey: string): Promise<ApiResponse<{ id: string; deleted: true }>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.deleteSchedule(id), {
    method: 'DELETE',
    idempotencyKey,
    headers: buildJsonHeaders(idempotencyKey),
  });
  const obj = unwrapBackupPayloadObject(res);
  if (obj && ('id' in obj || obj.deleted === true)) {
    return { ...(res as ApiResponse<unknown>), success: true, data: { id: String(obj.id ?? id), deleted: true } };
  }
  throw toRequestError(res, 'Failed to delete backup schedule');
}
