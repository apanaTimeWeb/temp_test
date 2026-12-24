// RESPONSIBILITY: Typed API client for subscriptions_overview wired to /api/v1/superadmin/subscriptions/overview.
// FLOW: Feature caller -> superadmin_subscriptions_overview.api.ts -> apiFetch -> backend controllers

import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/config/superadmin_subscriptions_overview.url_config';
import {
  SubscriptionOverviewPromotionQuoteSchema,
  type BulkWhatsappDispatchRequestDto,
  type BulkWhatsappDispatchResponseDto,
  type SubscriptionOverviewPromotionQuoteDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/schemas/SuperadminSubscriptionsOverviewResponseSchema';

const HTTP_STATUS = {
  BAD_GATEWAY: 502,
} as const;

export const SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_SUBSCRIPTIONS_OVERVIEW',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API,
} as const;

export async function fetchSubscriptionsOverview(
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<unknown[]>> {
  const qs = params
    ? new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';
  const url = qs
    ? `${SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.list}?${qs}`
    : SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.list;
  return apiFetch<unknown[]>(url, { method: 'GET' });
}

export async function fetchSubscriptionsSummary(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.summary, { method: 'GET' });
}

export async function fetchSubscriptionPlansCatalog(): Promise<ApiResponse<unknown[]>> {
  return apiFetch<unknown[]>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.plansCatalog, { method: 'GET' });
}

export async function fetchSubscriptionLibrariesCatalog(): Promise<ApiResponse<unknown[]>> {
  return apiFetch<unknown[]>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.librariesCatalog, { method: 'GET' });
}

export async function validateSubscriptionPromotion(
  code: string,
  amount?: number,
  planId?: string,
): Promise<ApiResponse<SubscriptionOverviewPromotionQuoteDto>> {
  const res = await apiFetch<unknown>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.validatePromotion(code, amount, planId), {
    method: 'GET',
  });
  if (!res.success) return res;
  const parsed = SubscriptionOverviewPromotionQuoteSchema.safeParse(res.data);
  if (!parsed.success) {
    return {
      success: false,
      data: null,
      message: 'Unexpected response format from promotion validation service.',
      errorCode: 'INVALID_RESPONSE_SCHEMA',
      statusCode: HTTP_STATUS.BAD_GATEWAY,
      requestId: res.requestId,
    };
  }
  return { ...res, data: parsed.data };
}

export async function fetchSubscriptionDetail(subscriptionId: string): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.detail(subscriptionId), {
    method: 'GET',
  });
}

export async function fetchSubscriptionHistory(subscriptionId: string): Promise<ApiResponse<unknown[]>> {
  return apiFetch<unknown[]>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.history(subscriptionId), {
    method: 'GET',
  });
}

export async function createSubscription(
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.create, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function updateSubscription(
  subscriptionId: string,
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.update(subscriptionId), {
    method: 'PATCH',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function applySubscriptionAction(
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.actions, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}

export async function dispatchSubscriptionWhatsappBatch(
  payload: BulkWhatsappDispatchRequestDto,
  idempotencyKey: string,
): Promise<ApiResponse<BulkWhatsappDispatchResponseDto>> {
  return apiFetch<BulkWhatsappDispatchResponseDto>(
    SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_API.whatsappDispatch,
    {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    },
  );
}
