// api/superadmin_data_backup_operations.api.ts
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_API } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/config/superadmin_data_backup_operations.url_config';
import type {
  SuperadminBackupSchedule,
  SuperadminFullPlatformBackupRequest,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';
import type { SuperadminBackupScheduleFormValues } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';

function normalizeBackupSchedule(raw: Record<string, unknown>): SuperadminBackupSchedule {
  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? raw.scope ?? 'Platform Backup'),
    frequency: (raw.frequency as SuperadminBackupSchedule['frequency']) ?? 'DAILY',
    cronExpression: String(raw.cronExpression ?? '0 2 * * *'),
    scope: (raw.scope as SuperadminBackupSchedule['scope']) ?? 'PLATFORM_FULL',
    storageTarget: (raw.storageTarget as SuperadminBackupSchedule['storageTarget']) ?? 'AWS_S3_STANDARD',
    retentionDays: typeof raw.retentionDays === 'number' ? raw.retentionDays : 30,
    encryptionStandard: (raw.encryptionStandard as SuperadminBackupSchedule['encryptionStandard']) ?? 'AES_256_GCM',
    isActive: typeof raw.isActive === 'boolean' ? raw.isActive : true,
    lastRunTimestamp: String(raw.lastRunTimestamp ?? raw.createdAt ?? 'Just now'),
    lastRunStatus: (raw.lastRunStatus as SuperadminBackupSchedule['lastRunStatus']) ?? 'SUCCESS',
    nextRunTimestamp: String(raw.nextRunTimestamp ?? 'Scheduled'),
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
    return res as ApiResponse<SuperadminBackupSchedule[]>;
  }
  throw new Error('Unexpected response from backup schedules endpoint');
}

export async function createSuperadminBackupSchedule(
  payload: SuperadminBackupScheduleFormValues,
  idempotencyKey: string
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  const res = await apiFetch<SuperadminBackupSchedule>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.createSchedule, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(
      payload.scope === 'TENANT_DATABASES'
        ? { scope: 'TENANT_SNAPSHOT', libraryId: '00000000-0000-4000-8000-000000000001' }
        : { scope: 'PLATFORM_FULL' },
    ),
  });
  if (res && !res.success) return res;
  if (res && res.data) return res;
  throw new Error('Unexpected response from create backup schedule endpoint');
}

export async function toggleSuperadminBackupScheduleStatus(
  id: string,
  isActive: boolean,
  idempotencyKey: string
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  return apiFetch<SuperadminBackupSchedule>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.toggleScheduleStatus(id), {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ isActive }),
  });
}

export async function triggerSuperadminFullPlatformBackup(
  payload: SuperadminFullPlatformBackupRequest,
  idempotencyKey: string
): Promise<ApiResponse<{ snapshotId: string; status: string; estimatedCompletionTime: string }>> {
  return apiFetch<{ snapshotId: string; status: string; estimatedCompletionTime: string }>(
    SUPERADMIN_DATA_BACKUP_OPERATIONS_API.triggerFullPlatformBackup,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(
        payload.scope === 'TENANT_DATABASES'
          ? { scope: 'TENANT_SNAPSHOT', libraryId: '00000000-0000-4000-8000-000000000001' }
          : { scope: 'PLATFORM_FULL' },
      ),
    }
  );
}
