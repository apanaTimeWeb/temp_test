// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.api.ts
/**
 * @file superadmin_data_export_management.api.ts
 * @description API client for Tenant & Branch Data Export Operations.
 */

import { apiFetch } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
import { EXPORT_MANAGEMENT_URLS } from '@/app/frontend_superadmin/superadmin_data/data_export_management/config/superadmin_data_export_management.url_config';
import type {
  ExportJobRecord,
  TenantOption,
  BranchOption,
  CreateExportPayload,
  ExportManagementOverview,
} from '@/app/frontend_superadmin/superadmin_data/data_export_management/types/superadmin_data_export_management.types';

function assertNotExplicitFailure(res: unknown): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    throw new Error(String((res as { message?: unknown }).message || 'Request failed'));
  }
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
  const payload = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res;
  if (!payload || typeof payload !== 'object') {
    throw new Error('Unexpected response from export overview endpoint');
  }
  return payload as ExportManagementOverview;
}

export async function fetchExportJobs(filters?: {
  scope?: string;
  status?: string;
  tenantId?: string;
}): Promise<ExportJobRecord[]> {
  const searchParams = new URLSearchParams();
  if (filters?.scope) searchParams.set('scope', filters.scope);
  if (filters?.status) searchParams.set('status', filters.status);
  if (filters?.tenantId) searchParams.set('tenantId', filters.tenantId);
  const qs = searchParams.toString();
  const endpoint = `${EXPORT_MANAGEMENT_URLS.JOBS_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  if (items) return items as ExportJobRecord[];
  const payload = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res;
  return Array.isArray(payload) ? (payload as ExportJobRecord[]) : [];
}

export async function fetchExportTenants(): Promise<TenantOption[]> {
  const res = await apiFetch<unknown>(EXPORT_MANAGEMENT_URLS.TENANTS_LIST);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  if (items) return items as TenantOption[];
  const payload = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res;
  return Array.isArray(payload) ? (payload as TenantOption[]) : [];
}

export async function fetchExportBranches(tenantId?: string): Promise<BranchOption[]> {
  const searchParams = new URLSearchParams();
  if (tenantId) searchParams.set('tenantId', tenantId);
  const qs = searchParams.toString();
  const endpoint = `${EXPORT_MANAGEMENT_URLS.BRANCHES_LIST}${qs ? `?${qs}` : ''}`;

  const res = await apiFetch<unknown>(endpoint);
  assertNotExplicitFailure(res);
  const items = extractSuperadminArray(res);
  if (items) return items as BranchOption[];
  const payload = res && typeof res === 'object' && 'data' in res ? (res as { data: unknown }).data : res;
  return Array.isArray(payload) ? (payload as BranchOption[]) : [];
}

export async function triggerDataExport(payload: CreateExportPayload): Promise<ExportJobRecord> {
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-exp-' + Date.now();

  const res = await apiFetch<ExportJobRecord>(EXPORT_MANAGEMENT_URLS.TRIGGER_EXPORT, {
    method: 'POST',
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      dataset: 'USAGE',
      format: (String(payload.format ?? 'CSV').toUpperCase() === 'JSON'
        ? 'JSON'
        : String(payload.format ?? 'CSV').toUpperCase() === 'XLSX'
          ? 'XLSX'
          : 'CSV'),
    }),
  });
  if (!res.success) throw new Error(res.message);
  return res.data;
}

export async function cancelExportJob(id: string): Promise<{ success: boolean }> {
  const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'idemp-cancel-' + Date.now();
  const res = await apiFetch<{ success: boolean }>(EXPORT_MANAGEMENT_URLS.CANCEL_EXPORT(id), {
    method: 'POST',
    idempotencyKey,
  });
  if (!res.success) throw new Error(res.message);
  return res.data;
}
