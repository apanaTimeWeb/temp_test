// RESPONSIBILITY: Define the typed API/query boundary for plans promotions wired to backend-superadmin.
// FLOW: Feature caller -> superadmin_plans/plans_promotions/api/superadmin_plans_promotions.api.ts -> apiFetch -> backend /api/v1/superadmin/plans/promotions
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_PLANS_PROMOTIONS_API } from '@/app/frontend_superadmin/superadmin_plans/plans_promotions/config/superadmin_plans_promotions.url_config';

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
  maxUses: number;
  usesCount: number;
  status: string;
  revision: number;
}

export interface SuperadminPlansPromotionsCreatePayload {
  code: string;
  description: string | null;
  active: boolean;
  discountKind: 'PERCENT' | 'FIXED' | 'PERCENTAGE' | 'FIXED_MINOR';
  discountAmountMinor: string | null;
  currency: string | null;
  discountPercent: string | number | null;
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
): Promise<ApiResponse<SuperadminPlansPromotionsItemDto[]>> {
  const qs = params
    ? new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';
  const url = qs ? `${SUPERADMIN_PLANS_PROMOTIONS_API.list}?${qs}` : SUPERADMIN_PLANS_PROMOTIONS_API.list;
  return apiFetch<SuperadminPlansPromotionsItemDto[]>(url, { method: 'GET' });
}

export async function fetchPromotionById(id: string): Promise<ApiResponse<SuperadminPlansPromotionsItemDto>> {
  return apiFetch<SuperadminPlansPromotionsItemDto>(SUPERADMIN_PLANS_PROMOTIONS_API.detail(id), {
    method: 'GET',
  });
}

export async function createPromotion(
  payload: SuperadminPlansPromotionsCreatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminPlansPromotionsItemDto>> {
  return apiFetch<SuperadminPlansPromotionsItemDto>(SUPERADMIN_PLANS_PROMOTIONS_API.create, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function updatePromotion(
  id: string,
  payload: Partial<SuperadminPlansPromotionsCreatePayload>,
  idempotencyKey: string,
  ifMatchRevision: number,
): Promise<ApiResponse<SuperadminPlansPromotionsItemDto>> {
  return apiFetch<SuperadminPlansPromotionsItemDto>(SUPERADMIN_PLANS_PROMOTIONS_API.update(id), {
    method: 'PUT',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
      'If-Match': `"${ifMatchRevision}"`,
    },
  });
}
