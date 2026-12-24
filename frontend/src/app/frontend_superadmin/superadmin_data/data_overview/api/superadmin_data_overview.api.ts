// api/superadmin_data_overview.api.ts
// API service client for Superadmin Data Overview

import { apiFetch, apiFetchBlob, type ApiResponse } from '@/lib/api';
import { extractDataOverviewArray } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/SuperadminDataOverviewEnvelope';
import { DataOverviewRequestError } from '@/app/frontend_superadmin/superadmin_data/data_overview/utils/SuperadminDataOverviewError';
import { SUPERADMIN_DATA_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_data/data_overview/config/superadmin_data_overview.url_config';
import {
  SuperadminDataOverviewActivityItemSchema,
  SuperadminDataOverviewMetricsSchema,
  SuperadminDataOverviewRpoRtoSchema,
  SuperadminDataOverviewStorageCategorySchema,
  SuperadminQuickBackupResponseSchema,
  SuperadminRestoreDrillResponseSchema,
  type SuperadminDataQuickBackupPayload,
  type SuperadminQuickBackupResponse,
  type SuperadminRestoreDrillResponse,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/schemas/superadmin_data_overview.schemas';
import type {
  SuperadminDataOverviewMetrics,
  SuperadminDataOverviewRpoRtoStatus,
  SuperadminDataOverviewActivityItem,
  SuperadminDataOverviewStorageCategory,
} from '@/app/frontend_superadmin/superadmin_data/data_overview/types/superadmin_data_overview.types';

export function safeApiError(res: unknown, fallback = 'Request failed'): string {
  const code =
    res && typeof res === 'object' && 'code' in res
      ? String((res as { code?: unknown }).code ?? '').toUpperCase()
      : '';
  if (code === 'UNAUTHORIZED' || code === 'UNAUTHENTICATED') return 'Authentication required.';
  if (code === 'FORBIDDEN') return 'You do not have permission to perform this action.';
  if (code === 'NOT_FOUND') return 'Requested resource was not found.';
  if (code === 'CONFLICT') return 'Request conflicts with current state. Please refresh and retry.';
  if (code === 'VALIDATION_ERROR' || code === 'BAD_REQUEST') return 'Invalid request parameters.';
  return fallback;
}

function assertNotFailureEnvelope(res: unknown): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    const meta = res as { statusCode?: number; errorCode?: string };
    throw new DataOverviewRequestError(safeApiError(res, 'Request failed'), meta.statusCode, meta.errorCode);
  }
}

function unwrapPayload(res: unknown): unknown {
  assertNotFailureEnvelope(res);
  if (res && typeof res === 'object' && 'data' in res) {
    const inner = (res as { data?: unknown }).data;
    if (inner !== undefined && inner !== null) return inner;
  }
  return res;
}

export async function fetchSuperadminDataOverviewMetrics(): Promise<ApiResponse<SuperadminDataOverviewMetrics>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getOverviewMetrics);
  const raw = unwrapPayload(res);
  const parsed = SuperadminDataOverviewMetricsSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Unexpected response from data overview metrics endpoint');
  }
  return { success: true, message: '', data: parsed.data, requestId: '' };
}

export async function fetchSuperadminDataOverviewRpoRto(): Promise<ApiResponse<SuperadminDataOverviewRpoRtoStatus>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getRpoRtoStatus);
  const raw = unwrapPayload(res);
  const parsed = SuperadminDataOverviewRpoRtoSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Unexpected response from RPO/RTO status endpoint');
  }
  return { success: true, message: '', data: parsed.data, requestId: '' };
}

export async function fetchSuperadminDataOverviewActivity(): Promise<ApiResponse<SuperadminDataOverviewActivityItem[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getRecentActivity);
  assertNotFailureEnvelope(res);
  const items = extractDataOverviewArray(res);
  const rawList = items ?? (Array.isArray(unwrapPayload(res)) ? (unwrapPayload(res) as unknown[]) : null);
  if (!rawList) {
    throw new Error('Unexpected response from recent activity endpoint');
  }
  const validated: SuperadminDataOverviewActivityItem[] = [];
  for (const item of rawList) {
    const parsed = SuperadminDataOverviewActivityItemSchema.safeParse(item);
    if (!parsed.success) {
      throw new Error('Malformed activity item received from server');
    }
    validated.push(parsed.data);
  }
  return { success: true, message: '', data: validated, requestId: '' };
}

export async function fetchSuperadminDataOverviewStorage(): Promise<ApiResponse<SuperadminDataOverviewStorageCategory[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getStorageBreakdown);
  assertNotFailureEnvelope(res);
  const items = extractDataOverviewArray(res);
  const rawList = items ?? (Array.isArray(unwrapPayload(res)) ? (unwrapPayload(res) as unknown[]) : null);
  if (!rawList) {
    throw new Error('Unexpected response from storage breakdown endpoint');
  }
  const validated: SuperadminDataOverviewStorageCategory[] = [];
  for (const item of rawList) {
    const parsed = SuperadminDataOverviewStorageCategorySchema.safeParse(item);
    if (!parsed.success) {
      throw new Error('Malformed storage breakdown item received from server');
    }
    validated.push(parsed.data);
  }
  return { success: true, message: '', data: validated, requestId: '' };
}

export async function triggerSuperadminQuickBackup(
  payload: SuperadminDataQuickBackupPayload,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminQuickBackupResponse>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.triggerQuickBackup, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(payload),
  });
  const raw = unwrapPayload(res) as Record<string, unknown>;
  const parsed = SuperadminQuickBackupResponseSchema.safeParse({
    snapshotId: raw?.snapshotId ?? raw?.id ?? '',
    status: raw?.status ?? 'COMPLETED',
    ...(raw?.sizeBytes !== undefined ? { sizeBytes: raw.sizeBytes } : {}),
    ...(typeof raw?.sha256Checksum === 'string' ? { sha256Checksum: raw.sha256Checksum } : {}),
  });
  if (!parsed.success) {
    throw new Error('Invalid quick backup response from server');
  }
  return {
    success: true,
    message: 'Local backup completed.',
    data: parsed.data,
    requestId: '',
  };
}

export async function downloadSuperadminBackup(backupId: string): Promise<void> {
  const blob = await apiFetchBlob(SUPERADMIN_DATA_OVERVIEW_API.downloadBackup(backupId));
  if (!blob) throw new Error('Backup download unavailable');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `library-backup-${backupId.slice(0, 8)}.dump`;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function runSuperadminRestoreDrill(
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminRestoreDrillResponse>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.triggerRestoreDrill, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
  });
  const raw = unwrapPayload(res);
  const parsed = SuperadminRestoreDrillResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Invalid restore drill response from server');
  }
  return {
    success: true,
    message: 'Restore drill completed cleanly.',
    data: parsed.data,
    requestId: '',
  };
}
