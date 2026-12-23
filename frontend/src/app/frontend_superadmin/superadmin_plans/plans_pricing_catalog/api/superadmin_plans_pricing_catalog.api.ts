// RESPONSIBILITY: Define the typed API/query boundary for plans pricing catalog wired to backend-superadmin.
// FLOW: Feature caller -> superadmin_plans/plans_pricing_catalog/api/superadmin_plans_pricing_catalog.api.ts -> apiFetch -> backend /api/v1/superadmin/plans/catalog
import { apiFetch, type ApiResponse } from '@/lib/api';
import {
  unwrapPlansCatalogArray,
  unwrapPlansCatalogObject,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/utils/SuperadminPlansPricingCatalogEnvelope';
import { SUPERADMIN_PLANS_PRICING_CATALOG_API } from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/config/superadmin_plans_pricing_catalog.url_config';
import {
  PricingCatalogPaginationMetaSchema,
  PricingCatalogPlanDtoSchema,
  PricingCatalogSummarySchema,
  type PricingCatalogPaginationMeta,
  type PricingCatalogSummary,
} from '@/app/frontend_superadmin/superadmin_plans/plans_pricing_catalog/schemas/SuperadminPlansPricingCatalogPlanSchema';

export interface SuperadminPlansPricingCatalogPlanDto {
  id: string;
  name: string;
  currency: string;
  monthlyMinor: string;
  halfYearlyMinor: string | null;
  yearlyMinor: string | null;
  branchLimit: number | null;
  memberLimit: number | null;
  adminLimit: number | null;
  staffLimit: number | null;
  seatLimit: number | null;
  lockerLimit: number | null;
  smsCredits: number | null;
  whatsappCredits: number | null;
  storageLimitBytes: string | null;
  apiAccess: boolean | null;
  exportAccess: boolean | null;
  advancedReports: boolean | null;
  freeTrial: boolean | null;
  trialDays: number | null;
  backupPolicy: string | null;
  supportLevel: string | null;
  tierType: string | null;
  isPopular: boolean;
  active: boolean;
  revision: number;
}

export interface SuperadminPlansPricingCatalogCreatePayload {
  name: string;
  currency: string;
  monthlyMinor: string;
  halfYearlyMinor: string | null;
  yearlyMinor: string | null;
  branchLimit: number | null;
  memberLimit: number;
  adminLimit: number | null;
  staffLimit: number | null;
  seatLimit: number | null;
  lockerLimit: number | null;
  smsCredits: number | null;
  whatsappCredits: number | null;
  storageLimitBytes: string | null;
  apiAccess: boolean | null;
  exportAccess: boolean | null;
  advancedReports: boolean | null;
  freeTrial: boolean | null;
  trialDays: number | null;
  backupPolicy: string | null;
  supportLevel: string | null;
  tierType: string | null;
  isPopular: boolean;
  active: boolean;
}

export const SUPERADMIN_PLANS_PRICING_CATALOG_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_PLANS_PRICING_CATALOG',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_PLANS_PRICING_CATALOG_API,
} as const;

export async function fetchPricingPlans(
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<SuperadminPlansPricingCatalogPlanDto[]> & { meta?: PricingCatalogPaginationMeta; summary?: PricingCatalogSummary }> {
  const qs = params
    ? new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';
  const url = qs ? `${SUPERADMIN_PLANS_PRICING_CATALOG_API.list}?${qs}` : SUPERADMIN_PLANS_PRICING_CATALOG_API.list;
  const res = (await apiFetch<SuperadminPlansPricingCatalogPlanDto[]>(url, {
    method: 'GET',
  })) as ApiResponse<SuperadminPlansPricingCatalogPlanDto[]> & { meta?: unknown; summary?: unknown };
  if (!res.success) return res as ApiResponse<SuperadminPlansPricingCatalogPlanDto[]>;
  const { meta: rawMeta, summary: rawSummary, ...restRes } = res;
  const rawItems = unwrapPlansCatalogArray(res) ?? [];
  const parsedItems = rawItems.map((item) => {
    const parsed = PricingCatalogPlanDtoSchema.safeParse(item);
    if (!parsed.success) {
      throw new Error('Invalid pricing plan item received from catalog API.');
    }
    return parsed.data;
  });
  const parsedMeta = rawMeta !== undefined ? PricingCatalogPaginationMetaSchema.safeParse(rawMeta) : null;
  const parsedSummary = rawSummary !== undefined ? PricingCatalogSummarySchema.safeParse(rawSummary) : null;
  return {
    ...restRes,
    data: parsedItems,
    ...(parsedMeta?.success ? { meta: parsedMeta.data } : {}),
    ...(parsedSummary?.success ? { summary: parsedSummary.data } : {}),
  };
}

export async function fetchPricingPlanById(id: string): Promise<ApiResponse<SuperadminPlansPricingCatalogPlanDto>> {
  const res = await apiFetch<SuperadminPlansPricingCatalogPlanDto>(SUPERADMIN_PLANS_PRICING_CATALOG_API.detail(id), {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = PricingCatalogPlanDtoSchema.safeParse(unwrapPlansCatalogObject(res) ?? res.data);
  if (!parsed.success) {
    throw new Error('Invalid pricing plan detail payload received from catalog API.');
  }
  return { ...res, data: parsed.data };
}

export async function createPricingPlan(
  payload: SuperadminPlansPricingCatalogCreatePayload,
  idempotencyKey: string,
): Promise<ApiResponse<SuperadminPlansPricingCatalogPlanDto>> {
  const res = await apiFetch<SuperadminPlansPricingCatalogPlanDto>(SUPERADMIN_PLANS_PRICING_CATALOG_API.create, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  if (!res.success) return res;
  const parsed = PricingCatalogPlanDtoSchema.safeParse(unwrapPlansCatalogObject(res) ?? res.data);
  if (!parsed.success) {
    throw new Error('Invalid created pricing plan response received from catalog API.');
  }
  return { ...res, data: parsed.data };
}

export async function updatePricingPlan(
  id: string,
  payload: Partial<SuperadminPlansPricingCatalogCreatePayload>,
  idempotencyKey: string,
  ifMatchRevision: number,
): Promise<ApiResponse<SuperadminPlansPricingCatalogPlanDto>> {
  const res = await apiFetch<SuperadminPlansPricingCatalogPlanDto>(SUPERADMIN_PLANS_PRICING_CATALOG_API.update(id), {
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
  const parsed = PricingCatalogPlanDtoSchema.safeParse(unwrapPlansCatalogObject(res) ?? res.data);
  if (!parsed.success) {
    throw new Error('Invalid updated pricing plan response received from catalog API.');
  }
  return { ...res, data: parsed.data };
}
