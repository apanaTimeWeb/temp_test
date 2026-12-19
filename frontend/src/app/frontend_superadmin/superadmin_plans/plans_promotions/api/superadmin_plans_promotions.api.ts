// RESPONSIBILITY: Define the typed API/query boundary for plans_promotions wired 1:1 to backend-superadmin.
// FLOW: Hooks -> superadmin_plans_promotions.api.ts -> apiFetch -> backend /api/v1/superadmin/plans/promotions
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_PLANS_PROMOTIONS_API } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/config/superadmin_plans_promotions.url_config';
import {
  PromotionsItemDtoSchema,
  PromotionsPaginationMetaSchema,
  type PromotionsPaginationMeta,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/schemas/SuperadminPlansPromotionsPromoSchema';
import {
  unwrapPromotionsArray,
  unwrapPromotionsObject,
} from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/utils/SuperadminPlansPromotionsEnvelope';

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
  usesCount?: number;
  status?: string;
  revision: number;
}

/** Aligned strictly to backend `PromotionCreateRequestSchema`. */
export interface SuperadminPlansPromotionsCreatePayload {
  code: string;
  description: string | null;
  active: boolean;
  discountKind: 'PERCENT' | 'FIXED';
  discountAmountMinor: string | null;
  currency: string | null;
  discountPercent: number | null;
  expiresAt: string | null;
  maxUses: number;
}

export const SUPERADMIN_PLANS_PROMOTIONS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_PLANS_PROMOTIONS',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_PLANS_PROMOTIONS_API,
} as const;

export async function fetchPromotions(
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<SuperadminPlansPromotionsItemDto[]> & { meta?: PromotionsPaginationMeta }> {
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
  })) as ApiResponse<SuperadminPlansPromotionsItemDto[]> & { meta?: unknown };
  if (!res.success) return res as ApiResponse<SuperadminPlansPromotionsItemDto[]>;
  const rawItems = unwrapPromotionsArray(res) ?? [];
  const parsedItems = rawItems.map((item) => {
    const parsed = PromotionsItemDtoSchema.safeParse(item);
    if (!parsed.success) throw new Error('Invalid promotion item received from catalog API.');
    return parsed.data;
  });
  const parsedMeta = res.meta !== undefined ? PromotionsPaginationMetaSchema.safeParse(res.meta) : null;
  return {
    ...res,
    data: parsedItems,
    ...(parsedMeta?.success ? { meta: parsedMeta.data } : {}),
  };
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
