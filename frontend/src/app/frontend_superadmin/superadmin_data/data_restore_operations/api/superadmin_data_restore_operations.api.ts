// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api.ts
/**
 * @file superadmin_data_restore_operations.api.ts
 * @description API client for fetching backup history snapshots, executing authorized restores,
 * and triggering sandbox disaster recovery drills.
 */

import { apiFetch } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { RESTORE_OPERATIONS_URLS } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/config/superadmin_data_restore_operations.url_config';
import type {
  BackupSnapshotRecord,
  RestoreDrillRecord,
  RestoreExecutionRequest,
  RestoreExecutionResponse,
  RestoreOperationsOverview,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';

export async function fetchRestoreOverview(): Promise<RestoreOperationsOverview> {
  const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.OVERVIEW);
  if (res && typeof res === 'object' && 'success' in res) {
    const env = res as { success?: boolean; message?: string; data?: RestoreOperationsOverview };
    if (!env.success) {
      throw new Error(env.message || 'Failed to load restore overview');
    }
    if (env.data) return env.data;
  } else if (res && typeof res === 'object') {
    return res as RestoreOperationsOverview;
  }
  throw new Error('Unexpected response from restore overview endpoint');
}

export async function fetchBackupSnapshots(filters?: {
  scope?: string;
  tenantId?: string;
  search?: string;
}): Promise<BackupSnapshotRecord[]> {
  const searchParams = new URLSearchParams();
  if (filters?.scope) searchParams.set('scope', filters.scope);
  if (filters?.tenantId) searchParams.set('tenantId', filters.tenantId);
  if (filters?.search) searchParams.set('search', filters.search);
  const qs = searchParams.toString();
  const endpoint = `${RESTORE_OPERATIONS_URLS.SNAPSHOTS_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    throw new Error((res as { message?: string }).message || 'Failed to load backup snapshots');
  }
  const items = extractSuperadminArray(res);
  if (items) return items as BackupSnapshotRecord[];
  if (res && typeof res === 'object' && Array.isArray((res as { data?: unknown }).data)) {
    return (res as { data: BackupSnapshotRecord[] }).data;
  }
  return [];
}

export async function fetchDrillHistory(): Promise<RestoreDrillRecord[]> {
  const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.DRILLS_LIST);
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    throw new Error((res as { message?: string }).message || 'Failed to load drill history');
  }
  const items = extractSuperadminArray(res);
  if (items) return items as RestoreDrillRecord[];
  if (res && typeof res === 'object' && Array.isArray((res as { data?: unknown }).data)) {
    return (res as { data: RestoreDrillRecord[] }).data;
  }
  return [];
}

export async function executeRestore(
  payload: RestoreExecutionRequest
): Promise<RestoreExecutionResponse> {
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-' + Date.now();
  const res = await apiFetch<RestoreExecutionResponse>(RESTORE_OPERATIONS_URLS.EXECUTE_RESTORE, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (res && typeof res === 'object' && 'success' in res) {
    const env = res as unknown as { success?: boolean; message?: string; data?: RestoreExecutionResponse };
    if (!env.success) throw new Error(env.message || 'Request failed');
    if (env.data) return env.data;
  } else if (res && typeof res === 'object') {
    return res;
  }
  throw new Error('Unexpected response from endpoint');
}

export async function triggerSandboxDrill(snapshotId: string, notes: string): Promise<RestoreDrillRecord> {
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-drill-' + Date.now();
  const res = await apiFetch<RestoreDrillRecord>(RESTORE_OPERATIONS_URLS.TRIGGER_DRILL, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ snapshotId, notes }),
  });
  if (res && typeof res === 'object' && 'success' in res) {
    const env = res as unknown as { success?: boolean; message?: string; data?: RestoreDrillRecord };
    if (!env.success) throw new Error(env.message || 'Request failed');
    if (env.data) return env.data;
  } else if (res && typeof res === 'object') {
    return res;
  }
  throw new Error('Unexpected response from endpoint');
}
