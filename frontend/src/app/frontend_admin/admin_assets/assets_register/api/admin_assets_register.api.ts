// api/admin_assets_register.api.ts
import { ADMIN_ASSETS_REGISTER_API } from '@/app/frontend_admin/admin_assets/assets_register/config/admin_assets_register.url_config';
import { AdminAssetRecordSchema, AdminAssetsRegisterKpiSummarySchema } from '@/app/frontend_admin/admin_assets/assets_register/schemas/AdminAssetsRegisterSchemas';
import type { AdminAssetRecord, AdminAssetsRegisterFilterParams, AdminAssetsRegisterKpiSummary, CreateAssetPayload, UpdateAmcPayload, UpdateAssetPayload } from '@/app/frontend_admin/admin_assets/assets_register/types/AdminAssetsRegisterTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';
import { z } from 'zod';

const AdminAssetListResponseSchema = z.array(AdminAssetRecordSchema);

function toNonNegInt(value: unknown): number {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) {
      const big = BigInt(trimmed);
      if (big <= BigInt(Number.MAX_SAFE_INTEGER)) return Number(big);
    }
  }
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : 0;
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.trunc(n), Number.MAX_SAFE_INTEGER) : 0;
}

function normalizeAssetItem(item: unknown): unknown {
  if (!item || typeof item !== 'object') return item;
  const a = item as Record<string, unknown>;
  return {
    ...a,
    branchName: typeof a.branchName === 'string' && a.branchName.trim() ? a.branchName : '—',
    locationWithinBranch: typeof a.locationWithinBranch === 'string' && a.locationWithinBranch.trim() ? a.locationWithinBranch : '—',
    purchaseDate: typeof a.purchaseDate === 'string' ? a.purchaseDate : '',
    purchaseCost: a.purchaseCost ?? toNonNegInt(a.purchaseCostMinor),
    currentBookValue: a.currentBookValue ?? toNonNegInt(a.currentBookValueMinor),
    vendorName: typeof a.vendorName === 'string' && a.vendorName.trim() ? a.vendorName : '—',
    vendorContact: typeof a.vendorContact === 'string' ? a.vendorContact : '',
    warrantyExpiryDate: typeof a.warrantyExpiryDate === 'string' ? a.warrantyExpiryDate : '',
  };
}

function normalizeAssetEnvelope(rawPayload: unknown, isList: boolean): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (isList && Array.isArray(env.data)) {
    return { ...env, data: env.data.map(normalizeAssetItem) };
  }
  if (!isList && env.data && typeof env.data === 'object') {
    return { ...env, data: normalizeAssetItem(env.data) };
  }
  return rawPayload;
}

function normalizeAssetKpisEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (!env.data || typeof env.data !== 'object') return rawPayload;
  const k = env.data as Record<string, unknown>;
  return {
    ...env,
    data: {
      totalAssetsCount: toNonNegInt(k.totalAssetsCount ?? k.totalAssets),
      totalCapExValue: k.totalCapExValue ?? toNonNegInt(k.totalPurchaseCostMinor),
      activeAmcCount: toNonNegInt(k.activeAmcCount),
      warrantyExpiringSoonCount: toNonNegInt(k.warrantyExpiringSoonCount),
      underRepairCount: toNonNegInt(k.underRepairCount),
    },
  };
}

function buildQueryString(params?: AdminAssetsRegisterFilterParams): string {
  const query = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'ALL') query.set('branchId', params.branchId);
  if (params?.category && params.category !== 'ALL') query.set('category', params.category);
  if (params?.status && params.status !== 'ALL') query.set('status', params.status);
  if (params?.amcStatus && params.amcStatus !== 'ALL') query.set('amcStatus', params.amcStatus);
  if (params?.search) query.set('search', params.search);
  query.set('limit', String(params?.limit ?? 100));
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

/** Fetches full asset register inventory filtered by branch, category, AMC status or keyword */
export async function fetchAdminAssets(params?: AdminAssetsRegisterFilterParams & { page?: number }): Promise<AdminAssetRecord[]> {
  const limit = params?.limit ?? 100;
  const fetchOne = async (page: number) => {
    const baseQs = buildQueryString({ ...params, limit });
    const sep = baseQs ? '&' : '?';
    const payload = await apiFetch<unknown>(`${ADMIN_ASSETS_REGISTER_API.list}${baseQs}${sep}page=${page}`);
    const meta = payload && typeof payload === 'object' && 'meta' in payload ? (payload as { meta?: { total?: number; totalPages?: number } }).meta : undefined;
    return { items: parseApiResponseData(normalizeAssetEnvelope(payload, true), AdminAssetListResponseSchema), meta };
  };
  if (params?.page && params.page > 0) return (await fetchOne(params.page)).items;
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((r) => [String(r.id), r]));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  for (let p = 2; p <= totalPages; p++) for (const r of (await fetchOne(p)).items) byId.set(String(r.id), r);
  return Array.from(byId.values());
}

/** Fetches single asset by ID */
export async function fetchAdminAssetDetail(id: string): Promise<AdminAssetRecord> {
  const payload = await apiFetch<unknown>(ADMIN_ASSETS_REGISTER_API.detail(id));
  return parseApiResponseData(normalizeAssetEnvelope(payload, false), AdminAssetRecordSchema);
}

/** Fetches aggregated CapEx and AMC warranty statistics scoped to branch when provided */
export async function fetchAdminAssetsKpis(branchId?: string): Promise<AdminAssetsRegisterKpiSummary> {
  const qs = branchId && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const payload = await apiFetch<unknown>(`${ADMIN_ASSETS_REGISTER_API.kpis}${qs}`);
  return parseApiResponseData(normalizeAssetKpisEnvelope(payload), AdminAssetsRegisterKpiSummarySchema);
}

/** Adds a new asset to central register */
export async function createAdminAsset(payload: CreateAssetPayload, idempotencyKey?: string): Promise<AdminAssetRecord> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const {
    branchName: _branchName,
    purchaseCost,
    purchaseCostPaise,
    purchaseDate,
    warrantyExpiryDate,
    amcExpiryDate,
    vendorContact,
    amcVendorContact,
    serialNumber,
    notes,
    ...rest
  } = payload as CreateAssetPayload & {
    branchName?: string;
    purchaseCost?: number;
    purchaseCostPaise?: number;
    purchaseCostMinor?: string;
  };
  const dtoBody = {
    ...rest,
    ...(purchaseDate?.trim() ? { purchaseDate: purchaseDate.trim() } : {}),
    ...(warrantyExpiryDate?.trim() ? { warrantyExpiryDate: warrantyExpiryDate.trim() } : {}),
    ...(amcExpiryDate?.trim() ? { amcExpiryDate: amcExpiryDate.trim() } : {}),
    ...(vendorContact?.trim() ? { vendorContact: vendorContact.trim() } : {}),
    ...(amcVendorContact?.trim() ? { amcVendorContact: amcVendorContact.trim() } : {}),
    ...(serialNumber?.trim() ? { serialNumber: serialNumber.trim() } : {}),
    ...(notes !== undefined ? { notes: notes.trim() } : {}),
    purchaseCostMinor: String(rest.purchaseCostMinor ?? purchaseCost ?? purchaseCostPaise ?? 0),
  };
  const response = await apiFetch<unknown>(ADMIN_ASSETS_REGISTER_API.create, {
    method: 'POST',
    idempotencyKey: resolvedKey,
    body: JSON.stringify(dtoBody),
  });
  return parseApiResponseData(normalizeAssetEnvelope(response, false), AdminAssetRecordSchema);
}

/** Updates AMC warranty contract and scheduled maintenance lifecycle */
export async function updateAdminAssetAmc(payload: UpdateAmcPayload, idempotencyKey?: string): Promise<AdminAssetRecord> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const { assetId, amcExpiryDate, nextScheduledServiceDate, notes, ...rest } = payload;
  const dtoBody = {
    ...rest,
    ...(amcExpiryDate?.trim() ? { amcExpiryDate: amcExpiryDate.trim() } : {}),
    ...(nextScheduledServiceDate?.trim() ? { nextScheduledServiceDate: nextScheduledServiceDate.trim() } : {}),
    ...(notes !== undefined ? { notes: notes.trim() } : {}),
  };
  const response = await apiFetch<unknown>(ADMIN_ASSETS_REGISTER_API.updateAmc(assetId), {
    method: 'PATCH',
    idempotencyKey: resolvedKey,
    body: JSON.stringify(dtoBody),
  });
  return parseApiResponseData(normalizeAssetEnvelope(response, false), AdminAssetRecordSchema);
}

/** Updates core asset attributes via PATCH /api/v1/admin/assets/:id */
export async function updateAdminAsset(payload: UpdateAssetPayload, idempotencyKey?: string): Promise<AdminAssetRecord> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const { assetId, ...rest } = payload;
  const response = await apiFetch<unknown>(ADMIN_ASSETS_REGISTER_API.update(assetId), {
    method: 'PATCH',
    idempotencyKey: resolvedKey,
    body: JSON.stringify(rest),
  });
  return parseApiResponseData(normalizeAssetEnvelope(response, false), AdminAssetRecordSchema);
}

/** Soft-deletes an asset via DELETE /api/v1/admin/assets/:id */
export async function deleteAdminAsset(assetId: string, idempotencyKey?: string): Promise<{ id: string }> {
  const resolvedKey = idempotencyKey ?? createIdempotencyKey();
  const response = await apiFetch<unknown>(ADMIN_ASSETS_REGISTER_API.delete(assetId), {
    method: 'DELETE',
    idempotencyKey: resolvedKey,
  });
  return parseApiResponseData(response, z.object({ id: z.string() }));
}

