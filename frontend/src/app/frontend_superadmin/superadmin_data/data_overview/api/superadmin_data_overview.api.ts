// api/superadmin_data_overview.api.ts
// API service client for Superadmin Data Overview with seamless mock fallbacks
import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { SUPERADMIN_DATA_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_data/data_overview/config/superadmin_data_overview.url_config';
import type {
  SuperadminDataOverviewMetrics,
  SuperadminDataOverviewRpoRtoStatus,
  SuperadminDataOverviewActivityItem,
  SuperadminDataOverviewStorageCategory,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';
import type { SuperadminDataQuickBackupPayload } from '@/app/frontend_superadmin/superadmin_data/data_overview/schemas/superadmin_data_overview.schemas';
import {
  MOCK_SUPERADMIN_DATA_OVERVIEW_METRICS,
  MOCK_SUPERADMIN_DATA_OVERVIEW_RPO_RTO,
  MOCK_SUPERADMIN_DATA_OVERVIEW_ACTIVITIES,
  MOCK_SUPERADMIN_DATA_OVERVIEW_STORAGE,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/mocks/fixtures/superadmin_data_overview.fixtures';

export async function fetchSuperadminDataOverviewMetrics(): Promise<ApiResponse<SuperadminDataOverviewMetrics>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getOverviewMetrics);
    if (res && !res.success && !isFrontendDemoModeEnabled()) {
      return res as ApiResponse<SuperadminDataOverviewMetrics>;
    }
    if (res && res.data && typeof res.data === 'object') {
      const d = res.data as Record<string, unknown>;
      if ('platformDrScore' in d || 'totalStorageUsedGb' in d || 'totalStorageGb' in d) return res as ApiResponse<SuperadminDataOverviewMetrics>;
    }
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from data overview metrics endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to hardcoded mock fixture
  }
  return {
    success: true,
    data: MOCK_SUPERADMIN_DATA_OVERVIEW_METRICS,
    message: 'Loaded metrics (mock)',
    requestId: 'mock-metrics',
  };
}

export async function fetchSuperadminDataOverviewRpoRto(): Promise<ApiResponse<SuperadminDataOverviewRpoRtoStatus>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getRpoRtoStatus);
    if (res && !res.success && !isFrontendDemoModeEnabled()) {
      return res as ApiResponse<SuperadminDataOverviewRpoRtoStatus>;
    }
    if (res && res.data && typeof res.data === 'object') {
      const d = res.data as Record<string, unknown>;
      if ('targetRpoMinutes' in d || 'rpoTargetMinutes' in d) return res as ApiResponse<SuperadminDataOverviewRpoRtoStatus>;
    }
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from RPO/RTO status endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to hardcoded mock fixture
  }
  return {
    success: true,
    data: MOCK_SUPERADMIN_DATA_OVERVIEW_RPO_RTO,
    message: 'Loaded RPO/RTO status (mock)',
    requestId: 'mock-rpo-rto',
  };
}

export async function fetchSuperadminDataOverviewActivity(): Promise<ApiResponse<SuperadminDataOverviewActivityItem[]>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getRecentActivity);
    if (res && !res.success && !isFrontendDemoModeEnabled()) {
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
    if (res && res.data && Array.isArray(res.data)) return res as ApiResponse<SuperadminDataOverviewActivityItem[]>;
    if (res && res.success) {
      return {
        ...(res as ApiResponse<unknown>),
        success: true,
        data: [],
      };
    }
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from recent activity endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to hardcoded mock fixture
  }
  return {
    success: true,
    data: MOCK_SUPERADMIN_DATA_OVERVIEW_ACTIVITIES,
    message: 'Loaded recent activity (mock)',
    requestId: 'mock-activity',
  };
}

export async function fetchSuperadminDataOverviewStorage(): Promise<ApiResponse<SuperadminDataOverviewStorageCategory[]>> {
  try {
    const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getStorageBreakdown);
    if (res && !res.success && !isFrontendDemoModeEnabled()) {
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
    if (res && res.data && Array.isArray(res.data)) return res as ApiResponse<SuperadminDataOverviewStorageCategory[]>;
    if (res && res.success) {
      return {
        ...(res as ApiResponse<unknown>),
        success: true,
        data: [],
      };
    }
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unexpected response from storage breakdown endpoint');
    }
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback to hardcoded mock fixture
  }
  return {
    success: true,
    data: MOCK_SUPERADMIN_DATA_OVERVIEW_STORAGE,
    message: 'Loaded storage breakdown (mock)',
    requestId: 'mock-storage',
  };
}

export async function triggerSuperadminQuickBackup(
  payload: SuperadminDataQuickBackupPayload,
  idempotencyKey: string
): Promise<ApiResponse<{ snapshotId: string; status: string }>> {
  try {
    return await apiFetch<{ snapshotId: string; status: string }>(SUPERADMIN_DATA_OVERVIEW_API.triggerQuickBackup, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    // Fallback simulation for frontend
  }
  return {
    success: true,
    data: {
      snapshotId: `snp-quick-${Date.now()}`,
      status: 'INITIATED',
    },
    message: `Instant snapshot for ${payload.backupType} initiated successfully!`,
    requestId: 'mock-quick-backup',
  };
}
