// api/superadmin_data_overview.api.ts
// API service client for Superadmin Data Overview
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { SUPERADMIN_DATA_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_data/data_overview/config/superadmin_data_overview.url_config';
import type {
  SuperadminDataOverviewMetrics,
  SuperadminDataOverviewRpoRtoStatus,
  SuperadminDataOverviewActivityItem,
  SuperadminDataOverviewStorageCategory,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';
import type { SuperadminDataQuickBackupPayload } from '@/app/frontend_superadmin/superadmin_data/data_overview/schemas/superadmin_data_overview.schemas';

export async function fetchSuperadminDataOverviewMetrics(): Promise<ApiResponse<SuperadminDataOverviewMetrics>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getOverviewMetrics);
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    return res as ApiResponse<SuperadminDataOverviewMetrics>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  if (raw && typeof raw === 'object' && ('platformDrScore' in raw || 'totalStorageUsedGb' in raw || 'totalStorageGb' in raw)) {
    return {
      success: true,
      message: '',
      data: raw as unknown as SuperadminDataOverviewMetrics,
      requestId: '',
    };
  }
  throw new Error('Unexpected response from data overview metrics endpoint');
}

export async function fetchSuperadminDataOverviewRpoRto(): Promise<ApiResponse<SuperadminDataOverviewRpoRtoStatus>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getRpoRtoStatus);
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    return res as ApiResponse<SuperadminDataOverviewRpoRtoStatus>;
  }
  const raw = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as Record<string, unknown> | undefined;
  if (raw && typeof raw === 'object' && ('targetRpoMinutes' in raw || 'rpoTargetMinutes' in raw)) {
    return {
      success: true,
      message: '',
      data: raw as unknown as SuperadminDataOverviewRpoRtoStatus,
      requestId: '',
    };
  }
  throw new Error('Unexpected response from RPO/RTO status endpoint');
}

export async function fetchSuperadminDataOverviewActivity(): Promise<ApiResponse<SuperadminDataOverviewActivityItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getRecentActivity);
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    return res as ApiResponse<SuperadminDataOverviewActivityItem[]>;
  }
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      success: true,
      message: '',
      data: items as SuperadminDataOverviewActivityItem[],
      requestId: '',
    };
  }
  if (res && typeof res === 'object' && Array.isArray((res as { data?: unknown }).data)) {
    return {
      success: true,
      message: '',
      data: (res as { data: SuperadminDataOverviewActivityItem[] }).data,
      requestId: '',
    };
  }
  if (res && typeof res === 'object' && (res as { success?: boolean }).success) {
    return {
      success: true,
      message: '',
      data: [],
      requestId: '',
    };
  }
  throw new Error('Unexpected response from recent activity endpoint');
}

export async function fetchSuperadminDataOverviewStorage(): Promise<ApiResponse<SuperadminDataOverviewStorageCategory[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getStorageBreakdown);
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    return res as ApiResponse<SuperadminDataOverviewStorageCategory[]>;
  }
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items as SuperadminDataOverviewStorageCategory[],
    };
  }
  if (res && res.data && Array.isArray(res.data)) {
    return res as ApiResponse<SuperadminDataOverviewStorageCategory[]>;
  }
  if (res && res.success) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: [],
    };
  }
  throw new Error('Unexpected response from storage breakdown endpoint');
}

export async function triggerSuperadminQuickBackup(
  payload: SuperadminDataQuickBackupPayload,
  idempotencyKey: string
): Promise<ApiResponse<{ snapshotId: string; status: string }>> {
  return apiFetch<{ snapshotId: string; status: string }>(SUPERADMIN_DATA_OVERVIEW_API.triggerQuickBackup, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
}

export async function runSuperadminRestoreDrill(
  idempotencyKey: string
): Promise<ApiResponse<{ drillId: string; snapshotId: string; status: string; checksumVerified: boolean; durationMs: number; tablesVerified: number }>> {
  return apiFetch(SUPERADMIN_DATA_OVERVIEW_API.triggerRestoreDrill, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
  });
}
