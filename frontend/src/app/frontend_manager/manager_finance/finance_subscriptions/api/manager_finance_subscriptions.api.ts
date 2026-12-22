import { MANAGER_FINANCE_SUBSCRIPTIONS_API } from '@/app/frontend_manager/manager_finance/finance_subscriptions/config/manager_finance_subscriptions.url_config';
import {
  ManagerFinanceSubscriptionItemSchema,
  ManagerFinanceSubscriptionsListSchema,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/schemas/ManagerFinanceSubscriptionsApiSchema';
import type { SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import type { z } from 'zod';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from subscriptions service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

function normalizeSubscriptionRow(
  r: z.infer<typeof ManagerFinanceSubscriptionItemSchema>,
  todayMs: number,
): SubscriptionListRecord {
  const endMs = r.endDate ? new Date(String(r.endDate)).setHours(0, 0, 0, 0) : NaN;
  const computedDaysLeft = Number.isFinite(endMs)
    ? Math.round((endMs - todayMs) / (1000 * 60 * 60 * 24))
    : 0;
  const rawStatus = String(r.status ?? 'active').toLowerCase();
  const status: SubscriptionListRecord['status'] =
    rawStatus === 'expired' || rawStatus === 'suspended' || rawStatus === 'cancelled'
      ? rawStatus
      : 'active';
  return {
    id: r.id,
    studentName: String(r.studentName ?? ''),
    smartId: String(r.smartId ?? ''),
    plan: String(r.plan ?? r.planName ?? 'Standard'),
    shift: String(r.shift ?? r.shiftName ?? 'Full Day'),
    startDate: String(r.startDate ?? ''),
    endDate: String(r.endDate ?? ''),
    base: typeof r.base === 'number' ? r.base : Number(r.baseAmountMinor ?? 0),
    discount: typeof r.discount === 'number' ? r.discount : Number(r.discountMinor ?? 0),
    total: typeof r.total === 'number' ? r.total : Number(r.totalAmountMinor ?? 0),
    paid: typeof r.paid === 'number' ? r.paid : Number(r.paidAmountMinor ?? 0),
    due: typeof r.due === 'number' ? r.due : Number(r.dueAmountMinor ?? 0),
    daysLeft: typeof r.daysLeft === 'number' ? r.daysLeft : computedDaysLeft,
    status,
  };
}

export async function fetchManagerSubscriptions(): Promise<ApiResponse<SubscriptionListRecord[]>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SUBSCRIPTIONS_API.LIST, { method: 'GET' });
  if (!res.success || !res.data) return res as ApiResponse<SubscriptionListRecord[]>;
  const parsed = ManagerFinanceSubscriptionsListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<SubscriptionListRecord[]>(res.requestId);
  const rawList = Array.isArray(parsed.data) ? parsed.data : parsed.data.items;
  const todayMs = new Date().setHours(0, 0, 0, 0);
  return { ...res, data: rawList.map((r) => normalizeSubscriptionRow(r, todayMs)) };
}

export async function renewManagerSubscription(
  id: string,
  body: {
    months: number;
    amountPaidMinor: number;
    discountMinor?: number;
    paymentMode: string;
    referenceNo?: string;
  },
  idempotencyKey: string,
): Promise<ApiResponse<SubscriptionListRecord>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SUBSCRIPTIONS_API.RENEW(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSubscriptionItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<SubscriptionListRecord>(res.requestId);
  return { ...res, data: normalizeSubscriptionRow(parsed.data, new Date().setHours(0, 0, 0, 0)) };
}

export async function upgradeManagerSubscription(
  id: string,
  body: {
    newPlanName: string;
    newShiftName: string;
    netPayableMinor: number;
    paymentMode?: string;
  },
  idempotencyKey: string,
): Promise<ApiResponse<SubscriptionListRecord>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SUBSCRIPTIONS_API.UPGRADE(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSubscriptionItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<SubscriptionListRecord>(res.requestId);
  return { ...res, data: normalizeSubscriptionRow(parsed.data, new Date().setHours(0, 0, 0, 0)) };
}

export async function cancelManagerSubscription(
  id: string,
  idempotencyKey: string,
): Promise<ApiResponse<SubscriptionListRecord>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SUBSCRIPTIONS_API.CANCEL(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({}),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceSubscriptionItemSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<SubscriptionListRecord>(res.requestId);
  return { ...res, data: normalizeSubscriptionRow(parsed.data, new Date().setHours(0, 0, 0, 0)) };
}

export interface ManagerSubscriptionsBulkNotifyResult {
  channel: 'SMS' | 'EMAIL';
  queuedCount: number;
  skippedCount: number;
  skipped: Array<{ subscriptionId: string; name: string; reason: string }>;
  deliveryMode: 'queued_outbox' | 'provider_configured_queued';
  notificationIds: string[];
}

export async function dispatchManagerSubscriptionsBulkNotify(
  body: { channel: 'SMS' | 'EMAIL'; subscriptionIds: string[]; subject?: string; message?: string },
  idempotencyKey: string,
): Promise<ApiResponse<ManagerSubscriptionsBulkNotifyResult>> {
  return apiFetch<ManagerSubscriptionsBulkNotifyResult>(MANAGER_FINANCE_SUBSCRIPTIONS_API.BULK_NOTIFY, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
}
