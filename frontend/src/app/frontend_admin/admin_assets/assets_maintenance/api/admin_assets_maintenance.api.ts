// RESPONSIBILITY: Typed read-only API client for admin assets maintenance list and KPI endpoints.
// FLOW: hooks/useAdminAssetsMaintenanceState.ts -> admin_assets_maintenance.api.ts -> apiFetch

import { ADMIN_ASSETS_MAINTENANCE_API } from '@/app/frontend_admin/admin_assets/assets_maintenance/config/admin_assets_maintenance.url_config';
import {
  AdminAssetMaintenanceKpisSchema,
  AdminAssetMaintenanceListSchema,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/schemas/AdminAssetsMaintenanceSchemas';
import type {
  AdminAssetMaintenanceKpis,
  AdminAssetsMaintenanceFilterParams,
  AdminAssetsMaintenanceListResult,
} from '@/app/frontend_admin/admin_assets/assets_maintenance/types/AdminAssetsMaintenanceTypes';
import { apiFetch } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';

function buildListQueryString(params?: AdminAssetsMaintenanceFilterParams): string {
  const qs = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'ALL') qs.set('branchId', params.branchId);
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.priority && params.priority !== 'ALL') qs.set('priority', params.priority);
  if (params?.maintenanceType && params.maintenanceType !== 'ALL') {
    qs.set('maintenanceType', params.maintenanceType);
  }
  if (params?.search?.trim()) qs.set('search', params.search.trim());
  qs.set('page', String(params?.page && params.page >= 1 ? params.page : 1));
  qs.set('limit', String(params?.limit && params.limit >= 1 ? Math.min(100, params.limit) : 10));
  return `?${qs.toString()}`;
}

export async function fetchAdminAssetsMaintenanceLogs(
  params?: AdminAssetsMaintenanceFilterParams,
): Promise<AdminAssetsMaintenanceListResult> {
  const payload = await apiFetch<unknown>(`${ADMIN_ASSETS_MAINTENANCE_API.list}${buildListQueryString(params)}`);
  const rawItems = parseApiResponseData(payload, AdminAssetMaintenanceListSchema);
  const items = rawItems.map((row) => ({
    ...row,
    branchName: row.branchName ?? null,
    assetCode: row.assetCode ?? null,
    assetName: row.assetName ?? null,
    expenseId: row.expenseId ?? null,
    scheduledDate: row.scheduledDate ?? null,
    completedDate: row.completedDate ?? null,
    vendorName: row.vendorName ?? null,
    costMinor: row.costMinor ?? '0',
    currency: row.currency ?? 'INR',
    priority: row.priority ?? 'ROUTINE',
    maintenanceType: row.maintenanceType ?? 'PREVENTIVE',
    autoPostToExpenses: row.autoPostToExpenses ?? false,
    expensePaymentSource: row.expensePaymentSource ?? null,
    revision: row.revision ?? 0,
    createdAt: row.createdAt ?? '',
    updatedAt: row.updatedAt ?? '',
  }));
  const rawMeta =
    payload && typeof payload === 'object' && 'meta' in payload
      ? (payload as { meta?: Partial<AdminAssetsMaintenanceListResult['meta']> }).meta
      : undefined;
  const page = Number(rawMeta?.page ?? params?.page ?? 1);
  const limit = Number(rawMeta?.limit ?? params?.limit ?? 10);
  const total = Number(rawMeta?.total ?? items.length);
  const totalPages = Number(rawMeta?.totalPages ?? Math.max(1, Math.ceil(total / Math.max(1, limit))));

  return {
    items,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: Boolean(rawMeta?.hasNextPage ?? page < totalPages),
      hasPrevPage: Boolean(rawMeta?.hasPrevPage ?? page > 1),
    },
  };
}

export async function fetchAdminAssetsMaintenanceKpis(
  branchId?: string,
): Promise<AdminAssetMaintenanceKpis> {
  const qs = branchId && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const payload = await apiFetch<unknown>(`${ADMIN_ASSETS_MAINTENANCE_API.kpis}${qs}`);
  const raw = parseApiResponseData(payload, AdminAssetMaintenanceKpisSchema);
  return {
    totalLogs: raw.totalLogs,
    pendingCount: raw.pendingCount,
    inProgressCount: raw.inProgressCount,
    completedCount: raw.completedCount,
    completedCostMinor: raw.completedCostMinor ?? '0',
    currency: raw.currency ?? 'INR',
  };
}
