// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api.ts
/**
 * @file superadmin_data_restore_operations.api.ts
 * @description API client for fetching backup history snapshots, executing authorized restores,
 * verifying snapshot checksums, and triggering sandbox disaster recovery drills.
 */

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { RESTORE_OPERATIONS_URLS } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/config/superadmin_data_restore_operations.url_config';
import {
  BackupSnapshotRecordSchema,
  RestoreDrillRecordSchema,
  RestoreExecutionResponseSchema,
  RestoreOperationsOverviewSchema,
  VerifyChecksumResponseSchema,
  type VerifyChecksumResponse,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/schemas/superadmin_data_restore_operations.schemas';
import type {
  BackupSnapshotRecord,
  RestoreDrillRecord,
  RestoreExecutionRequest,
  RestoreExecutionResponse,
  RestoreOperationsOverview,
} from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/types/superadmin_data_restore_operations.types';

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

export async function fetchRestoreOverview(): Promise<RestoreOperationsOverview> {
  const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.OVERVIEW);
  const raw = unwrapPayload(res);
  const parsed = RestoreOperationsOverviewSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Unexpected response from restore overview endpoint');
  }
  return parsed.data;
}

export async function fetchBackupSnapshots(filters?: {
  scope?: string;
  tenantId?: string;
  search?: string;
}): Promise<BackupSnapshotRecord[]> {
  const searchParams = new URLSearchParams();
  if (filters?.scope && filters.scope !== 'ALL') searchParams.set('scope', filters.scope);
  if (filters?.tenantId && filters.tenantId !== 'ALL') searchParams.set('tenantId', filters.tenantId);
  if (filters?.search?.trim()) searchParams.set('search', filters.search.trim());
  const qs = searchParams.toString();
  const endpoint = `${RESTORE_OPERATIONS_URLS.SNAPSHOTS_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  assertNotFailureEnvelope(res);
  const items = extractSuperadminArray(res);
  const rawList = items ?? (Array.isArray(unwrapPayload(res)) ? (unwrapPayload(res) as unknown[]) : []);
  return rawList
    .map((item) => BackupSnapshotRecordSchema.safeParse(item))
    .filter((r): r is { success: true; data: BackupSnapshotRecord } => r.success)
    .map((r) => r.data);
}

export async function fetchDrillHistory(): Promise<RestoreDrillRecord[]> {
  const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.DRILLS_LIST);
  assertNotFailureEnvelope(res);
  const items = extractSuperadminArray(res);
  const rawList = items ?? (Array.isArray(unwrapPayload(res)) ? (unwrapPayload(res) as unknown[]) : []);
  return rawList
    .map((item) => RestoreDrillRecordSchema.safeParse(item))
    .filter((r): r is { success: true; data: RestoreDrillRecord } => r.success)
    .map((r) => r.data);
}

export async function executeRestore(
  payload: RestoreExecutionRequest,
  idempotencyKey?: string,
): Promise<RestoreExecutionResponse> {
  const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.EXECUTE_RESTORE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const raw = unwrapPayload(res);
  const parsed = RestoreExecutionResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Unexpected response from execute restore endpoint');
  }
  return parsed.data;
}

export async function triggerSandboxDrill(
  snapshotId: string,
  notes: string,
  idempotencyKey?: string,
): Promise<RestoreDrillRecord> {
  const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.TRIGGER_DRILL, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ snapshotId, notes }),
  });
  const raw = unwrapPayload(res);
  const parsed = RestoreDrillRecordSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Unexpected response from sandbox drill endpoint');
  }
  return parsed.data;
}

export async function verifySnapshotChecksum(
  snapshotId: string,
  idempotencyKey?: string,
): Promise<VerifyChecksumResponse> {
  const res = await apiFetch<unknown>(RESTORE_OPERATIONS_URLS.VERIFY_CHECKSUM(snapshotId), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  const raw = unwrapPayload(res);
  const parsed = VerifyChecksumResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Unexpected response from verify checksum endpoint');
  }
  return parsed.data;
}
