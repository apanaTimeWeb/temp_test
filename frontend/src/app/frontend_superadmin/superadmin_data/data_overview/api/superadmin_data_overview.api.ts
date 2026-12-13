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
  if (res && !res.success) {
    return res as ApiResponse<SuperadminDataOverviewMetrics>;
  }
  if (res && res.data && typeof res.data === 'object') {
    const d = res.data as Record<string, unknown>;
    if ('platformDrScore' in d || 'totalStorageUsedGb' in d || 'totalStorageGb' in d) {
      return res as ApiResponse<SuperadminDataOverviewMetrics>;
    }
  }
  throw new Error('Unexpected response from data overview metrics endpoint');
}

export async function fetchSuperadminDataOverviewRpoRto(): Promise<ApiResponse<SuperadminDataOverviewRpoRtoStatus>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getRpoRtoStatus);
  if (res && !res.success) {
    return res as ApiResponse<SuperadminDataOverviewRpoRtoStatus>;
  }
  if (res && res.data && typeof res.data === 'object') {
    const d = res.data as Record<string, unknown>;
    if ('targetRpoMinutes' in d || 'rpoTargetMinutes' in d) {
      return res as ApiResponse<SuperadminDataOverviewRpoRtoStatus>;
    }
  }
  throw new Error('Unexpected response from RPO/RTO status endpoint');
}

export async function fetchSuperadminDataOverviewActivity(): Promise<ApiResponse<SuperadminDataOverviewActivityItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getRecentActivity);
  if (res && !res.success) {
    return res as ApiResponse<SuperadminDataOverviewActivityItem[]>;
  }
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: items as SuperadminDataOverviewActivityItem[],
    };
  }
  if (res && res.data && Array.isArray(res.data)) {
    return res as ApiResponse<SuperadminDataOverviewActivityItem[]>;
  }
  if (res && res.success) {
    return {
      ...(res as ApiResponse<unknown>),
      success: true,
      data: [],
    };
  }
  throw new Error('Unexpected response from recent activity endpoint');
}

export async function fetchSuperadminDataOverviewStorage(): Promise<ApiResponse<SuperadminDataOverviewStorageCategory[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getStorageBreakdown);
  if (res && !res.success) {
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
