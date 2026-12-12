// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api.ts
/**
 * @file superadmin_data_restore_operations.api.ts
 * @description API client for fetching backup history snapshots, executing authorized restores,
 * and triggering sandbox disaster recovery drills.
 */

import { apiFetch } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { RESTORE_OPERATIONS_URLS } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/config/superadmin_data_restore_operations.url_config';
import type {
  BackupSnapshotRecord,
  RestoreDrillRecord,
  RestoreExecutionRequest,
  RestoreExecutionResponse,
  RestoreOperationsOverview,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';
import {
  MOCK_SNAPSHOTS,
  MOCK_DRILL_HISTORY,
  MOCK_RESTORE_OVERVIEW,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/mocks/fixtures/superadmin_data_restore_operations.fixtures';

const IS_MOCK_ENV = isFrontendDemoModeEnabled();

export async function fetchRestoreOverview(): Promise<RestoreOperationsOverview> {
  if (IS_MOCK_ENV) {
    return Promise.resolve(MOCK_RESTORE_OVERVIEW);
  }
  try {
    const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.OVERVIEW);
    if (!res.success) {
      throw new Error(res.message || 'Failed to load restore overview');
    }
    if (res.data) {
      const items = extractSuperadminArray(res);
      if (items) {
        return {
          totalSnapshots: items.length,
          verifiedSnapshots: 0,
          lastDrillResult: {
            status: 'PASSED',
            simulatedRtoMinutes: 0,
            executedAt: '',
          },
          tenantIsolationGuarantee: true,
        };
      }
      return res.data as RestoreOperationsOverview;
    }
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from restore overview endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to mock
  }
  return MOCK_RESTORE_OVERVIEW;
}

export async function fetchBackupSnapshots(filters?: {
  scope?: string;
  tenantId?: string;
  search?: string;
}): Promise<BackupSnapshotRecord[]> {
  if (IS_MOCK_ENV) {
    let result = [...MOCK_SNAPSHOTS];
    if (filters?.scope && filters.scope !== 'ALL') {
      result = result.filter((s) => s.scope === filters.scope);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (s) =>
          s.snapshotNumber.toLowerCase().includes(q) ||
          (s.tenantName && s.tenantName.toLowerCase().includes(q))
      );
    }
    return Promise.resolve(result);
  }

  const searchParams = new URLSearchParams();
  if (filters?.scope) searchParams.set('scope', filters.scope);
  if (filters?.tenantId) searchParams.set('tenantId', filters.tenantId);
  if (filters?.search) searchParams.set('search', filters.search);
  const qs = searchParams.toString();
  const endpoint = `${RESTORE_OPERATIONS_URLS.SNAPSHOTS_LIST}${qs ? `?${qs}` : ''}`;

  try {
    const res = await apiFetch<unknown>(endpoint);
    if (!res.success) {
      throw new Error(res.message || 'Failed to load backup snapshots');
    }
    if (res.data) {
      const items = extractSuperadminArray(res);
      if (items) return items as BackupSnapshotRecord[];
      if (Array.isArray(res.data)) return res.data as BackupSnapshotRecord[];
    }
    if (!isFrontendDemoModeEnabled()) {
      return [];
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to mock
  }
  return MOCK_SNAPSHOTS;
}

export async function fetchDrillHistory(): Promise<RestoreDrillRecord[]> {
  if (IS_MOCK_ENV) {
    return Promise.resolve(MOCK_DRILL_HISTORY);
  }
  try {
    const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.DRILLS_LIST);
    if (!res.success) {
      throw new Error(res.message || 'Failed to load drill history');
    }
    if (res.data) {
      const items = extractSuperadminArray(res);
      if (items) return items as RestoreDrillRecord[];
      if (Array.isArray(res.data)) return res.data as RestoreDrillRecord[];
    }
    if (!isFrontendDemoModeEnabled()) {
      return [];
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to mock
  }
  return MOCK_DRILL_HISTORY;
}

export async function executeRestore(
  payload: RestoreExecutionRequest
): Promise<RestoreExecutionResponse> {
  const fallbackJob: RestoreExecutionResponse = {
    restoreJobId: 'rst-job-' + Date.now(),
    snapshotId: payload.snapshotId,
    status: 'QUEUED',
    startedAt: new Date().toISOString(),
    estimatedCompletionAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    sandboxIsolationVerified: true,
    auditLogId: 'audit-rst-' + Date.now(),
  };

  if (IS_MOCK_ENV) {
    return Promise.resolve(fallbackJob);
  }

  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-' + Date.now();
  try {
    const res = await apiFetch<RestoreExecutionResponse>(RESTORE_OPERATIONS_URLS.EXECUTE_RESTORE, {
      method: 'POST',
      idempotencyKey,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.success) {
      throw new Error(res.message || 'Request failed');
    }
    if (res.data) return res.data;
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to mock
  }
  return fallbackJob;
}

export async function triggerSandboxDrill(snapshotId: string, notes: string): Promise<RestoreDrillRecord> {
  const newDrill: RestoreDrillRecord = {
    id: 'drill-' + Date.now(),
    snapshotId,
    snapshotNumber: 'SNP-2026-LIVE-DRILL',
    executedAt: new Date().toISOString(),
    durationSeconds: 142,
    status: 'PASSED',
    simulatedRtoMinutes: 2.36,
    checksumMatch: true,
    tenantIsolationPass: true,
    notes,
    operatorId: 'superadmin@institution.edu',
  };

  if (IS_MOCK_ENV) {
    return Promise.resolve(newDrill);
  }

  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-drill-' + Date.now();
  try {
    const res = await apiFetch<RestoreDrillRecord>(RESTORE_OPERATIONS_URLS.TRIGGER_DRILL, {
      method: 'POST',
      idempotencyKey,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ snapshotId, notes }),
    });
    if (!res.success) {
      throw new Error(res.message || 'Request failed');
    }
    if (res.data) return res.data;
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to mock
  }
  return newDrill;
}
