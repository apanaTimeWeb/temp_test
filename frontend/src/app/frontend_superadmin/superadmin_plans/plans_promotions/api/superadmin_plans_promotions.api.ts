// RESPONSIBILITY: Define the typed API/query boundary for plans_promotions wired 1:1 to backend-superadmin (incl. summary, planOptions, soft-delete).
// FLOW: Hooks -> superadmin_plans_promotions.api.ts -> apiFetch -> backend /api/v1/superadmin/plans/promotions
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_PLANS_PROMOTIONS_API } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/config/superadmin_plans_promotions.url_config';
import {
  PromotionPlanOptionSchema,
  PromotionsCatalogSummarySchema,
  PromotionsItemDtoSchema,
  PromotionsPaginationMetaSchema,
  type PromotionPlanOption,
  type PromotionsCatalogSummary,
  type PromotionsPaginationMeta,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import {
  unwrapPromotionsArray,
  unwrapPromotionsObject,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsEnvelope';
import { z } from 'zod';

export interface SuperadminPlansPromotionsItemDto {
  id: string;
  code: string;
  description: string | null;
  active: boolean;
  discountKind: 'PERCENT' | 'FIXED' | 'PERCENTAGE' | 'FIXED_MINOR';
  discountAmountMinor: string | null;
  currency: string | null;
  discountPercent: string | number | null;
  expiresAt: string | null;
  maxUses: number | null;
  applicablePlanIds?: string[] | null;
  usesCount?: number;
  status?: string;
  revision: number;
}

/** Aligned strictly to wired backend `parsePromotionWireDraft` (4-decimal percent string, minor units, optional plan UUIDs). */
export interface SuperadminPlansPromotionsCreatePayload {
  code: string;
  description: string | null;
  active: boolean;
  discountKind: 'PERCENT' | 'FIXED';
  discountAmountMinor: string | null;
  currency: string | null;
  discountPercent: string | null;
  expiresAt: string | null;
  maxUses: number;
  applicablePlanIds: string[] | null;
}

export const SUPERADMIN_PLANS_PROMOTIONS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_PLANS_PROMOTIONS',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_PLANS_PROMOTIONS_API,
} as const;

export async function fetchPromotions(
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<SuperadminPlansPromotionsItemDto[]> & { meta?: PromotionsPaginationMeta; summary?: PromotionsCatalogSummary }> {
  const qs = params
    ? new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';
  const url = qs ? `${SUPERADMIN_PLANS_PROMOTIONS_API.list}?${qs}` : SUPERADMIN_PLANS_PROMOTIONS_API.list;
  const res = (await apiFetch<SuperadminPlansPromotionsItemDto[]>(url, {
    method: 'GET',
  })) as ApiResponse<SuperadminPlansPromotionsItemDto[]> & { meta?: unknown; summary?: unknown };
  if (!res.success) return res as ApiResponse<SuperadminPlansPromotionsItemDto[]>;
  const { meta: rawMeta, summary: rawSummary, ...restRes } = res;
  const rawItems = unwrapPromotionsArray(restRes) ?? [];
  const parsedItems = rawItems.map((item) => {
    const parsed = PromotionsItemDtoSchema.safeParse(item);
    if (!parsed.success) throw new Error('Invalid promotion item received from catalog API.');
    return parsed.data;
  });
  const parsedMeta = rawMeta !== undefined ? PromotionsPaginationMetaSchema.safeParse(rawMeta) : null;
  const parsedSummary = rawSummary !== undefined ? PromotionsCatalogSummarySchema.safeParse(rawSummary) : null;
  return {
    ...restRes,
    data: parsedItems,
    ...(parsedMeta?.success ? { meta: parsedMeta.data } : {}),
    ...(parsedSummary?.success ? { summary: parsedSummary.data } : {}),
  };
}

export async function fetchPromotionPlanOptions(): Promise<ApiResponse<PromotionPlanOption[]>> {
  const res = await apiFetch<unknown[]>(SUPERADMIN_PLANS_PROMOTIONS_API.planOptions, { method: 'GET' });
  if (!res.success) return res as ApiResponse<PromotionPlanOption[]>;
  const rawItems = unwrapPromotionsArray(res) ?? [];
  const parsed = z.array(PromotionPlanOptionSchema).safeParse(rawItems);
  if (!parsed.success) throw new Error('Invalid plan options received from promotions API.');
  return { ...res, data: parsed.data };
}

export async function fetchPromotionById(id: string): Promise<ApiResponse<SuperadminPlansPromotionsItemDto>> {
  const res = await apiFetch<SuperadminPlansPromotionsItemDto>(SUPERADMIN_PLANS_PROMOTIONS_API.detail(id), {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = PromotionsItemDtoSchema.safeParse(unwrapPromotionsObject(res) ?? res.data);
  if (!parsed.success) throw new Error('Invalid promotion detail payload received from server.');
  return { ...res, data: parsed.data };
}

export async function createPromotion(
  payload: SuperadminPlansPromotionsCreatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminPlansPromotionsItemDto>> {
  const res = await apiFetch<SuperadminPlansPromotionsItemDto>(SUPERADMIN_PLANS_PROMOTIONS_API.create, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  if (!res.success) return res;
  const parsed = PromotionsItemDtoSchema.safeParse(unwrapPromotionsObject(res) ?? res.data);
  if (!parsed.success) throw new Error('Invalid created promotion payload received from server.');
  return { ...res, data: parsed.data };
}

export async function updatePromotion(
  id: string,
  payload: Partial<SuperadminPlansPromotionsCreatePayload>,
  idempotencyKey: string,
  ifMatchRevision: number,
): Promise<ApiResponse<SuperadminPlansPromotionsItemDto>> {
  const res = await apiFetch<SuperadminPlansPromotionsItemDto>(SUPERADMIN_PLANS_PROMOTIONS_API.update(id), {
    method: 'PUT',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
      'If-Match': `"${ifMatchRevision}"`,
    },
  });
  if (!res.success) return res;
  const parsed = PromotionsItemDtoSchema.safeParse(unwrapPromotionsObject(res) ?? res.data);
  if (!parsed.success) throw new Error('Invalid updated promotion payload received from server.');
  return { ...res, data: parsed.data };
}

export async function deletePromotion(
  id: string,
  idempotencyKey: string,
  ifMatchRevision: number,
): Promise<ApiResponse<{ id: string; revision: number; deleted: boolean }>> {
  return apiFetch<{ id: string; revision: number; deleted: boolean }>(SUPERADMIN_PLANS_PROMOTIONS_API.remove(id), {
    method: 'DELETE',
    idempotencyKey,
    headers: {
      'Idempotency-Key': idempotencyKey,
      'If-Match': `"${ifMatchRevision}"`,
    },
  });
}
