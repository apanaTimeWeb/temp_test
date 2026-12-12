// api/superadmin_data_backup_operations.api.ts
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';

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
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { SUPERADMIN_DATA_BACKUP_OPERATIONS_API } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/config/superadmin_data_backup_operations.url_config';
import type {
  SuperadminBackupSchedule,
  SuperadminFullPlatformBackupRequest,
} from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/types/superadmin_data_backup_operations.types';
import type { SuperadminBackupScheduleFormValues } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/schemas/superadmin_data_backup_operations.schemas';
import { MOCK_SUPERADMIN_BACKUP_SCHEDULES } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/mocks/fixtures/superadmin_data_backup_operations.fixtures';

// In-memory state so frontend user interactions (create policy, toggle on/off) reflect immediately
let activeSchedules = [...MOCK_SUPERADMIN_BACKUP_SCHEDULES];

export async function fetchSuperadminBackupSchedules(): Promise<ApiResponse<SuperadminBackupSchedule[]>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.getSchedules);
    if (res && !res.success && !isFrontendDemoModeEnabled()) {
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
    if (res && res.data && Array.isArray(res.data)) return res as ApiResponse<SuperadminBackupSchedule[]>;
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from backup schedules endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback in case backend is offline
  }
  return {
    success: true,
    data: activeSchedules,
    message: 'Loaded backup schedules (mock)',
    requestId: 'mock-sched-list',
  };
}

export async function createSuperadminBackupSchedule(
  payload: SuperadminBackupScheduleFormValues,
  idempotencyKey: string
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  const newSchedule: SuperadminBackupSchedule = {
    id: `sched-${Date.now()}`,
    name: payload.name,
    frequency: payload.frequency,
    cronExpression: payload.cronExpression,
    scope: payload.scope,
    storageTarget: payload.storageTarget,
    retentionDays: payload.retentionDays,
    encryptionStandard: payload.encryptionStandard,
    isActive: true,
    lastRunTimestamp: 'Never (New policy)',
    lastRunStatus: 'SUCCESS',
    nextRunTimestamp: 'Pending next cron window',
  };

  try {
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
    if (res && !res.success && !isFrontendDemoModeEnabled()) {
      return res;
    }
    if (res && res.data) {
      activeSchedules = [res.data, ...activeSchedules];
      return res;
    }
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from create backup schedule endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback simulation for frontend
  }

  activeSchedules = [newSchedule, ...activeSchedules];
  return {
    success: true,
    data: newSchedule,
    message: `Backup policy "${payload.name}" created successfully!`,
    requestId: 'mock-create-sched',
  };
}

export async function toggleSuperadminBackupScheduleStatus(
  id: string,
  isActive: boolean,
  idempotencyKey: string
): Promise<ApiResponse<SuperadminBackupSchedule>> {
  activeSchedules = activeSchedules.map((s) => (s.id === id ? { ...s, isActive } : s));
  const updated = activeSchedules.find((s) => s.id === id) || activeSchedules[0];

  try {
    return await apiFetch<SuperadminBackupSchedule>(SUPERADMIN_DATA_BACKUP_OPERATIONS_API.toggleScheduleStatus(id), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({ isActive }),
    });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback simulation for frontend
  }

  return {
    success: true,
    data: updated,
    message: `Schedule status changed to ${isActive ? 'Active' : 'Inactive'}`,
    requestId: 'mock-toggle-sched',
  };
}

export async function triggerSuperadminFullPlatformBackup(
  payload: SuperadminFullPlatformBackupRequest,
  idempotencyKey: string
): Promise<ApiResponse<{ snapshotId: string; status: string; estimatedCompletionTime: string }>> {
  try {
    return await apiFetch<{ snapshotId: string; status: string; estimatedCompletionTime: string }>(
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
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback simulation for frontend
  }

  return {
    success: true,
    data: {
      snapshotId: `snp-full-${Date.now()}`,
      status: 'INITIATED',
      estimatedCompletionTime: '12 minutes',
    },
    message: 'Full Platform Disaster Recovery Snapshot triggered successfully!',
    requestId: 'mock-full-backup',
  };
}
