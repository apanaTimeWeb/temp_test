// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api.ts
/**
 * @file superadmin_data_restore_operations.api.ts
 * @description API client for fetching backup history snapshots, executing authorized restores,
 * verifying snapshot checksums, and triggering sandbox disaster recovery drills.
 */

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { SUPERADMIN_DATA_RESTORE_OPERATIONS_API } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/config/superadmin_data_restore_operations.url_config';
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
import { extractRestoreOperationsArray } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/utils/SuperadminDataRestoreOperationsEnvelope';
import { RestoreOperationsRequestError } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/utils/SuperadminDataRestoreOperationsError';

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
    const rec = res as { statusCode?: unknown; errorCode?: unknown; code?: unknown };
    const statusCode = typeof rec.statusCode === 'number' ? rec.statusCode : undefined;
    const errorCode =
      typeof rec.errorCode === 'string' ? rec.errorCode : typeof rec.code === 'string' ? rec.code : undefined;
    throw new RestoreOperationsRequestError(safeApiError(res, 'Request failed'), statusCode, errorCode);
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
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_RESTORE_OPERATIONS_API.overview);
  const parsed = RestoreOperationsOverviewSchema.safeParse(unwrapPayload(res));
  if (!parsed.success) throw new Error('Unexpected response from restore overview endpoint');
  return parsed.data;
}

export async function fetchBackupSnapshots(filters?: {
  scope?: string;
  tenantId?: string;
  search?: string;
}): Promise<BackupSnapshotRecord[]> {
  const params = new URLSearchParams();
  if (filters?.scope && filters.scope !== 'ALL') params.set('scope', filters.scope);
  if (filters?.tenantId && filters.tenantId !== 'ALL') params.set('tenantId', filters.tenantId);
  if (filters?.search?.trim()) params.set('search', filters.search.trim());
  const qs = params.toString();
  const res = await apiFetch<unknown>(`${SUPERADMIN_DATA_RESTORE_OPERATIONS_API.getSnapshotHistory}${qs ? `?${qs}` : ''}`);
  assertNotFailureEnvelope(res);
  const unwrapped = unwrapPayload(res);
  const rawList = extractRestoreOperationsArray(res) ?? (Array.isArray(unwrapped) ? unwrapped : null);
  if (!rawList) throw new Error('Unexpected response from backup snapshots endpoint');
  const validated: BackupSnapshotRecord[] = [];
  for (const item of rawList) {
    const parsed = BackupSnapshotRecordSchema.safeParse(item);
    if (!parsed.success) throw new Error('Malformed backup snapshot record received from server');
    validated.push(parsed.data);
  }
  return validated;
}

export async function fetchDrillHistory(): Promise<RestoreDrillRecord[]> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_RESTORE_OPERATIONS_API.getRestoreDrills);
  assertNotFailureEnvelope(res);
  const unwrapped = unwrapPayload(res);
  const rawList = extractRestoreOperationsArray(res) ?? (Array.isArray(unwrapped) ? unwrapped : null);
  if (!rawList) throw new Error('Unexpected response from restore drills endpoint');
  const validated: RestoreDrillRecord[] = [];
  for (const item of rawList) {
    const parsed = RestoreDrillRecordSchema.safeParse(item);
    if (!parsed.success) throw new Error('Malformed restore drill record received from server');
    validated.push(parsed.data);
  }
  return validated;
}

export async function executeRestore(
  payload: RestoreExecutionRequest,
  idempotencyKey?: string,
): Promise<RestoreExecutionResponse> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_RESTORE_OPERATIONS_API.executeRestore, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const parsed = RestoreExecutionResponseSchema.safeParse(unwrapPayload(res));
  if (!parsed.success) throw new Error('Unexpected response from execute restore endpoint');
  return parsed.data;
}

export async function triggerSandboxDrill(
  snapshotId: string,
  notes: string,
  idempotencyKey?: string,
): Promise<RestoreDrillRecord> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_RESTORE_OPERATIONS_API.runSandboxDrill, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ snapshotId, notes }),
  });
  const parsed = RestoreDrillRecordSchema.safeParse(unwrapPayload(res));
  if (!parsed.success) throw new Error('Unexpected response from sandbox drill endpoint');
  return parsed.data;
}

export async function verifySnapshotChecksum(
  snapshotId: string,
  idempotencyKey?: string,
): Promise<VerifyChecksumResponse> {
  const res = await apiFetch<unknown>(SUPERADMIN_DATA_RESTORE_OPERATIONS_API.verifySnapshotChecksum(snapshotId), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
  });
  const parsed = VerifyChecksumResponseSchema.safeParse(unwrapPayload(res));
  if (!parsed.success) throw new Error('Unexpected response from verify checksum endpoint');
  return parsed.data;
}
