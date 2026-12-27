import { MANAGER_FINANCE_SUBSCRIPTIONS_API } from '@/app/frontend_manager/manager_finance/finance_subscriptions/config/manager_finance_subscriptions.url_config';
import {
  ManagerFinanceSubscriptionItemSchema,
  ManagerFinanceSubscriptionOptionsSchema,
  ManagerFinanceSubscriptionsListSchema,
  type ManagerFinanceSubscriptionOptions,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/schemas/ManagerFinanceSubscriptionsApiSchema';
import type { SubscriptionListRecord } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from subscriptions service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
}

function parseLocalDateNoonMs(raw: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0).getTime();
  return new Date(raw).setHours(12, 0, 0, 0);
}

function normalizeSubscriptionRow(
  r: z.infer<typeof ManagerFinanceSubscriptionItemSchema>,
  todayMs: number,
): SubscriptionListRecord {
  const endMs = r.endDate ? parseLocalDateNoonMs(String(r.endDate)) : NaN;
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
    planDurationDays: r.planDurationDays !== undefined ? Math.max(1, Number(r.planDurationDays) || 30) : 30,
    planPriceMinor: r.planPriceMinor !== undefined ? Number(r.planPriceMinor) : undefined,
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
    ...(r.memberStatus ? { memberStatus: String(r.memberStatus) } : {}),
  };
}

export interface FetchManagerSubscriptionsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  plan?: string;
  shift?: string;
}

function buildSubQueryString(params?: FetchManagerSubscriptionsParams): string {
  if (!params) return '';
  const query = new URLSearchParams();
  if (params.status) query.set('status', params.status);
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.plan?.trim()) query.set('plan', params.plan.trim());
  if (params.shift?.trim()) query.set('shift', params.shift.trim());
  if (params.page !== undefined) query.set('page', String(params.page));
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchManagerSubscriptions(
  params?: FetchManagerSubscriptionsParams,
): Promise<ApiResponse<SubscriptionListRecord[]>> {
  const qs = buildSubQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_SUBSCRIPTIONS_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success || !res.data) return res as ApiResponse<SubscriptionListRecord[]>;
  const parsed = ManagerFinanceSubscriptionsListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<SubscriptionListRecord[]>(res.requestId);
  const rawList = Array.isArray(parsed.data) ? parsed.data : parsed.data.items;
  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0).getTime();
  return { ...res, data: rawList.map((r) => normalizeSubscriptionRow(r, todayMs)) };
}

const ExportCsvSchema = z.object({ filename: z.string(), csv: z.string(), count: z.coerce.number() }).strict();

export async function exportManagerSubscriptionsReport(
  params?: Omit<FetchManagerSubscriptionsParams, 'page' | 'limit'>,
): Promise<ApiResponse<{ filename: string; csv: string; count: number }>> {
  const qs = buildSubQueryString(params);
  const res = await apiFetch<unknown>(`${MANAGER_FINANCE_SUBSCRIPTIONS_API.EXPORT_CSV}${qs}`, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ExportCsvSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ filename: string; csv: string; count: number }>(res.requestId);
  return { ...res, data: parsed.data };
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
    targetPlanId?: string;
    targetShiftId?: string;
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

export async function fetchManagerSubscriptionOptions(): Promise<ApiResponse<ManagerFinanceSubscriptionOptions>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_SUBSCRIPTIONS_API.OPTIONS, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerFinanceSubscriptionOptionsSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<ManagerFinanceSubscriptionOptions>(res.requestId);
  return { ...res, data: parsed.data };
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
