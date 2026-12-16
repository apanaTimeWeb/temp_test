// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.api.ts
/**
 * @file superadmin_data_export_management.api.ts
 * @description API client for Tenant & Branch Data Export Operations.
 */

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { EXPORT_MANAGEMENT_URLS } from '@/app/frontend_superadmin/superadmin_data/data_export_management/config/superadmin_data_export_management.url_config';
import {
  BranchOptionResponseSchema,
  CreateExportSchema,
  ExportJobResponseSchema,
  ExportOverviewResponseSchema,
  TenantOptionResponseSchema,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/schemas/superadmin_data_export_management.schemas';
import type {
  ExportJobRecord,
  TenantOption,
  BranchOption,
  CreateExportPayload,
  ExportManagementOverview,
  ExportFormat,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';

function assertNotExplicitFailure(res: unknown): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    throw new Error(String((res as { message?: unknown }).message || 'Request failed'));
  }
}

function extractPayloadObject(res: unknown): Record<string, unknown> | null {
  if (!res || typeof res !== 'object') return null;
  const rec = res as Record<string, unknown>;
  if ('success' in rec && rec.success === false) return null;
  if ('data' in rec && rec.data && typeof rec.data === 'object' && !Array.isArray(rec.data)) {
    return rec.data as Record<string, unknown>;
  }
  return rec;
}

function normalizeJobRecord(raw: unknown): ExportJobRecord {
  const parsed = ExportJobResponseSchema.parse(raw);
  return {
    id: parsed.id,
    exportNumber: parsed.exportNumber ?? `EXP-${parsed.id.slice(0, 8).toUpperCase()}`,
    scope: parsed.scope,
    tenantId: parsed.tenantId ?? parsed.libraryId ?? '',
    tenantName: parsed.tenantName,
    branchId: parsed.branchId,
    branchName: parsed.branchName,
    format: parsed.format as ExportFormat,
    entities: parsed.entities,
    sizeBytes: parsed.sizeBytes,
    sha256Checksum: parsed.sha256Checksum,
    downloadUrl: parsed.downloadUrl,
    status: parsed.status as ExportJobRecord['status'],
    progressPercent: parsed.progressPercent,
    createdAt: parsed.createdAt,
    expiresAt: parsed.expiresAt ?? parsed.createdAt,
    requestedBy: parsed.requestedBy ?? 'SuperAdmin',
    errorMessage: parsed.errorMessage,
  };
}

export async function fetchExportOverview(): Promise<ExportManagementOverview> {
  const res = await apiFetch<unknown>(EXPORT_MANAGEMENT_URLS.OVERVIEW);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  if (items) {
    return {
      activeJobsCount: items.length,
      completedTodayCount: 0,
      totalStorageUsedBytes: 0,
      totalExportsGenerated: items.length,
    };
  }
  const obj = extractPayloadObject(res);
  if (!obj) {
    throw new Error('Unexpected response from export overview endpoint');
  }
  const parsed = ExportOverviewResponseSchema.parse(obj);
  return {
    activeJobsCount: parsed.activeJobsCount || (parsed.queuedJobs ?? 0) + (parsed.processingJobs ?? 0),
    completedTodayCount: parsed.completedTodayCount || (parsed.readyJobs ?? 0),
    totalStorageUsedBytes: parsed.totalStorageUsedBytes,
    totalExportsGenerated: parsed.totalExportsGenerated || (parsed.totalJobs ?? 0),
  };
}

export async function fetchExportJobs(filters?: {
  scope?: string;
  status?: string;
  tenantId?: string;
}): Promise<ExportJobRecord[]> {
  const searchParams = new URLSearchParams();
  if (filters?.scope && filters.scope !== 'ALL') searchParams.set('scope', filters.scope);
  if (filters?.status && filters.status !== 'ALL') searchParams.set('status', filters.status);
  if (filters?.tenantId && filters.tenantId !== 'ALL') searchParams.set('tenantId', filters.tenantId);
  const qs = searchParams.toString();
  const endpoint = `${EXPORT_MANAGEMENT_URLS.JOBS_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  if (items) return items.map(normalizeJobRecord);
  const payload = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res;
  return Array.isArray(payload) ? payload.map(normalizeJobRecord) : [];
}

export async function fetchExportTenants(): Promise<TenantOption[]> {
  const res = await apiFetch<unknown>(EXPORT_MANAGEMENT_URLS.TENANTS_LIST);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  const rawList = items ?? [];
  return rawList.map((item) => {
    const parsed = TenantOptionResponseSchema.parse(item);
    return {
      id: parsed.id ?? parsed.libraryId ?? '',
      name: parsed.name,
      code: parsed.code,
      totalBranches: parsed.totalBranches,
      recordCount: parsed.recordCount,
    };
  });
}

export async function fetchExportBranches(tenantId?: string): Promise<BranchOption[]> {
  const searchParams = new URLSearchParams();
  if (tenantId) searchParams.set('tenantId', tenantId);
  const qs = searchParams.toString();
  const endpoint = `${EXPORT_MANAGEMENT_URLS.BRANCHES_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  const rawList = items ?? [];
  return rawList.map((item) => {
    const parsed = BranchOptionResponseSchema.parse(item);
    return {
      id: parsed.id ?? parsed.branchId ?? '',
      tenantId: parsed.tenantId ?? parsed.libraryId ?? '',
      name: parsed.name,
      code: parsed.code,
      recordCount: parsed.recordCount,
    };
  });
}

export async function triggerDataExport(
  payload: CreateExportPayload,
  idempotencyKey?: string,
): Promise<ExportJobRecord> {
  const validated = CreateExportSchema.parse(payload);
  const key = idempotencyKey ?? createIdempotencyKey();
  const res = await apiFetch<unknown>(EXPORT_MANAGEMENT_URLS.TRIGGER_EXPORT, {
    method: 'POST',
    idempotencyKey: key,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': key,
    },
    body: JSON.stringify({
      scope: validated.scope,
      tenantId: validated.tenantId,
      libraryId: validated.tenantId,
      ...(validated.scope === 'BRANCH' && validated.branchId ? { branchId: validated.branchId } : {}),
      format: validated.format,
      entities: validated.entities,
      ...(validated.encryptionPassword ? { encryptionPassword: validated.encryptionPassword } : {}),
      reason: validated.reason,
    }),
  });
  assertNotExplicitFailure(res);
  const obj = extractPayloadObject(res);
  if (obj && 'id' in obj) return normalizeJobRecord(obj);
  throw new Error('Failed to enqueue export job');
}

export async function cancelExportJob(
  id: string,
  idempotencyKey?: string,
): Promise<{ success: boolean }> {
  const key = idempotencyKey ?? createIdempotencyKey();
  const res = await apiFetch<unknown>(EXPORT_MANAGEMENT_URLS.CANCEL_EXPORT(id), {
    method: 'POST',
    idempotencyKey: key,
    headers: {
      'Idempotency-Key': key,
    },
  });
  assertNotExplicitFailure(res);
  return { success: true };
}
