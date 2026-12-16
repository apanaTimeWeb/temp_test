// api/superadmin_data_overview.api.ts
// API service client for Superadmin Data Overview

import { apiFetch, type ApiResponse } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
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

function assertNotFailureEnvelope(res: unknown): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    throw new Error(String((res as { message?: unknown }).message || 'Request failed'));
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
  const items = extractSuperadminArray(res);
  const rawList = items ?? (Array.isArray(unwrapPayload(res)) ? (unwrapPayload(res) as unknown[]) : null);
  if (!rawList) {
    if (res && typeof res === 'object' && (res as { success?: boolean }).success) {
      return { success: true, message: '', data: [], requestId: '' };
    }
    throw new Error('Unexpected response from recent activity endpoint');
  }
  const validated = rawList
    .map((item) => SuperadminDataOverviewActivityItemSchema.safeParse(item))
    .filter((r): r is { success: true; data: SuperadminDataOverviewActivityItem } => r.success)
    .map((r) => r.data);
  return { success: true, message: '', data: validated, requestId: '' };
}

export async function fetchSuperadminDataOverviewStorage(): Promise<ApiResponse<SuperadminDataOverviewStorageCategory[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_OVERVIEW_API.getStorageBreakdown);
  assertNotFailureEnvelope(res);
  const items = extractSuperadminArray(res);
  const rawList = items ?? (Array.isArray(unwrapPayload(res)) ? (unwrapPayload(res) as unknown[]) : null);
  if (!rawList) {
    if (res && typeof res === 'object' && (res as { success?: boolean }).success) {
      return { success: true, message: '', data: [], requestId: '' };
    }
    throw new Error('Unexpected response from storage breakdown endpoint');
  }
  const validated = rawList
    .map((item) => SuperadminDataOverviewStorageCategorySchema.safeParse(item))
    .filter((r): r is { success: true; data: SuperadminDataOverviewStorageCategory } => r.success)
    .map((r) => r.data);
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
    status: raw?.status ?? 'QUEUED',
  });
  if (!parsed.success) {
    throw new Error('Invalid quick backup response from server');
  }
  return {
    success: true,
    message: 'Quick Backup Snapshot queued successfully!',
    data: parsed.data,
    requestId: '',
  };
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
