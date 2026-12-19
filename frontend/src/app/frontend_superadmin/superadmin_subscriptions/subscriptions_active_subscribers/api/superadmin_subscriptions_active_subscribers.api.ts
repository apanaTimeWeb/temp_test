// RESPONSIBILITY: Typed API client for subscriptions_active_subscribers with Zod runtime validation.
// FLOW: Hooks -> api.ts -> apiFetch -> Zod -> backend ActiveSubscribers controller

import { apiFetch, createIdempotencyKey } from '@/lib/api';
import {
  unwrapActiveSubscribersArray,
  unwrapActiveSubscribersObject,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/utils/SuperadminSubscriptionsActiveSubscribersEnvelope';
import { SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/config/superadmin_subscriptions_active_subscribers.url_config';
import {
  ActiveSubscriberRecordSchema,
  ActiveSubscribersListPayloadSchema,
  BulkWhatsappDispatchRequestSchema,
  BulkWhatsappDispatchResponseSchema,
  type ActiveSubscriberRecordDto,
  type ActiveSubscribersListPayloadDto,
  type BulkWhatsappDispatchRequestDto,
  type BulkWhatsappDispatchResponseDto,
} from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_active_subscribers/schemas/SuperadminSubscriptionsActiveSubscribersSchema';

export const SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API,
} as const;

export interface FetchActiveSubscribersQuery {
  search?: string;
  status?: 'ALL' | 'Paid' | 'Due Soon' | 'Overdue';
  plan?: string;
  cycle?: 'ALL' | 'Monthly' | 'Yearly';
  page?: number;
  limit?: number;
}

function assertApiOk(res: unknown, fallbackMessage: string): void {
  if (res && typeof res === 'object' && 'success' in res && (res as { success: unknown }).success === false) {
    const msg = (res as { message?: unknown }).message;
    throw new Error(typeof msg === 'string' && msg.trim().length > 0 ? msg : fallbackMessage);
  }
}

export async function fetchActiveSubscribers(
  params: FetchActiveSubscribersQuery = {},
): Promise<ActiveSubscribersListPayloadDto> {
  const sp = new URLSearchParams();
  if (params.search && params.search.trim().length > 0) sp.set('search', params.search.trim());
  if (params.status && params.status !== 'ALL') sp.set('status', params.status);
  if (params.plan && params.plan !== 'all') sp.set('plan', params.plan);
  if (params.cycle && params.cycle !== 'ALL') sp.set('cycle', params.cycle);
  if (params.page !== undefined) sp.set('page', String(params.page));
  if (params.limit !== undefined) sp.set('limit', String(params.limit));

  const qs = sp.toString();
  const url = qs
    ? `${SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.list}?${qs}`
    : SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.list;

  const response = await apiFetch<unknown>(url, { method: 'GET' });
  assertApiOk(response, 'Failed to load active subscribers.');

  const obj = unwrapActiveSubscribersObject(response);
  if (obj && Array.isArray(obj.items)) {
    const parsed = ActiveSubscribersListPayloadSchema.safeParse(obj);
    if (parsed.success) {
      return parsed.data;
    }
  }

  const fallbackArr = unwrapActiveSubscribersArray<unknown>(response) ?? [];
  const items = fallbackArr
    .map((entry) => ActiveSubscriberRecordSchema.safeParse(entry))
    .filter((entry): entry is { success: true; data: ActiveSubscriberRecordDto } => entry.success)
    .map((entry) => entry.data);

  return {
    items,
    total: items.length,
    page: params.page ?? 1,
    limit: params.limit ?? 10,
  };
}

export async function dispatchSubscribersWhatsapp(
  payload: BulkWhatsappDispatchRequestDto,
  idempotencyKey = createIdempotencyKey(),
): Promise<BulkWhatsappDispatchResponseDto> {
  const validated = BulkWhatsappDispatchRequestSchema.parse(payload);
  const response = await apiFetch<unknown>(SUPERADMIN_SUBSCRIPTIONS_ACTIVE_SUBSCRIBERS_API.whatsappDispatch, {
    method: 'POST',
    body: JSON.stringify(validated),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  assertApiOk(response, 'Failed to record WhatsApp dispatch batch.');

  const obj = unwrapActiveSubscribersObject(response);
  const parsed = BulkWhatsappDispatchResponseSchema.safeParse(obj);
  if (!parsed.success) {
    throw new Error('Unexpected response from WhatsApp dispatch endpoint.');
  }
  return parsed.data;
}
