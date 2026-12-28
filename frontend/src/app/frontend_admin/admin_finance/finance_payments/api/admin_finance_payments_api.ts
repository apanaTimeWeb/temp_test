import { ADMIN_FINANCE_PAYMENTS_API } from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import { AdminFinancePaymentsResponseSchema } from '@/app/frontend_admin/admin_finance/finance_payments/schemas/AdminFinancePaymentsSchema';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

const VALID_PAYMENT_MODES = new Set(['cash', 'upi', 'card', 'bank']);

function toNonNegInt(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value.trim()) : NaN;
  const trunc = Number.isFinite(n) && n >= 0 ? Math.trunc(n) : NaN;
  return Number.isSafeInteger(trunc) ? trunc : 0;
}

function normalizePaymentsEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (env.success === false) {
    const msg = typeof env.message === 'string' && env.message.trim().length > 0 ? env.message : 'Failed to load payment history.';
    throw new ApiResponseError(msg, {
      errorCode: typeof env.errorCode === 'string' ? env.errorCode : undefined,
      statusCode: typeof env.statusCode === 'number' ? env.statusCode : undefined,
      requestId: typeof env.requestId === 'string' ? env.requestId : undefined,
    });
  }
  if (!Array.isArray(env.data)) return rawPayload;
  return {
    ...env,
    data: env.data.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const r = item as Record<string, unknown>;
      const rawMode = typeof r.mode === 'string' ? r.mode.trim().toLowerCase() : '';
      const resolvedName = r.studentName ?? r.memberName;
      return {
        ...r,
        date: r.date ?? r.paymentDate ?? '',
        studentName: displayValue(typeof resolvedName === 'string' ? resolvedName : resolvedName != null ? String(resolvedName) : null),
        smartId: typeof r.smartId === 'string' ? r.smartId : typeof r.memberCode === 'string' ? r.memberCode : undefined,
        branch: typeof r.branch === 'string' ? r.branch : typeof r.branchName === 'string' ? r.branchName : undefined,
        studentPhone: typeof r.studentPhone === 'string' ? r.studentPhone : typeof r.phone === 'string' ? r.phone : undefined,
        studentEmail: typeof r.studentEmail === 'string' ? r.studentEmail : typeof r.email === 'string' ? r.email : undefined,
        amount: r.amount ?? toNonNegInt(r.amountMinor),
        amountUnit: r.amountUnit ?? (r.amountMinor !== undefined ? 'minor' : undefined),
        currencyCode: r.currencyCode ?? r.currency,
        mode: VALID_PAYMENT_MODES.has(rawMode) ? rawMode : undefined,
        lateFee: r.lateFee ?? (r.lateFeeMinor != null ? toNonNegInt(r.lateFeeMinor) : undefined),
        txnId: r.txnId ?? undefined,
        receivedBy: r.receivedBy ?? undefined,
        remark: r.remark ?? undefined,
      };
    }),
  };
}

export interface FetchAdminFinancePaymentsParams {
  branchId?: string;
  status?: string;
  mode?: string;
  search?: string;
}

export async function fetchAdminFinancePayments(params?: FetchAdminFinancePaymentsParams) {
  const fetchOne = async (page: number) => {
    const qs = new URLSearchParams({ page: String(page), limit: '100' });
    if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') qs.set('branchId', params.branchId);
    if (params?.status && params.status.trim().toLowerCase() !== 'all') qs.set('status', params.status.trim().toUpperCase());
    if (params?.mode && params.mode.trim().toLowerCase() !== 'all') qs.set('mode', params.mode.trim().toUpperCase());
    if (params?.search && params.search.trim()) qs.set('search', params.search.trim());
    const payload = await apiFetch<unknown>(`${ADMIN_FINANCE_PAYMENTS_API.LIST}?${qs.toString()}`);
    const meta = payload && typeof payload === 'object' && 'meta' in payload ? (payload as { meta?: { total?: number; totalPages?: number } }).meta : undefined;
    return { items: parseApiResponseData(normalizePaymentsEnvelope(payload), AdminFinancePaymentsResponseSchema), meta };
  };
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((r) => [String(r.id), r]));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / 100)) || 1));
  for (let p = 2; p <= totalPages; p++) {
    for (const r of (await fetchOne(p)).items) byId.set(String(r.id), r);
  }
  return Array.from(byId.values());
}

export interface AdminFineWaiverItem {
  id: string;
  memberId: string;
  memberName: string;
  smartId: string | null;
  branchName: string | null;
  fineType: string;
  amountMinor: string;
  waivedMinor: string;
  waiveReason: string | null;
  status: string;
  dueDate: string;
  paidAt: string | null;
}

export async function fetchAdminFinesAndWaivers(branchId?: string): Promise<AdminFineWaiverItem[]> {
  const qs = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') qs.set('branchId', branchId);
  const query = qs.toString();
  const url = `${ADMIN_FINANCE_PAYMENTS_API.FINES_WAIVERS}${query ? `?${query}` : ''}`;
  const payload = await apiFetch<unknown>(url);
  const env = payload as { success?: boolean; data?: unknown; message?: string; errorCode?: string; statusCode?: number; requestId?: string };
  if (env && env.success === false) {
    throw new ApiResponseError(env.message?.trim() || 'Failed to load fines and waivers.', {
      errorCode: env.errorCode,
      statusCode: env.statusCode,
      requestId: env.requestId,
    });
  }
  if (!env?.success || !Array.isArray(env.data)) return [];
  return env.data as AdminFineWaiverItem[];
}

export interface CreateAdminFinancePaymentPayload {
  branchId: string;
  memberId: string;
  paymentDate: string;
  amountMinor: number;
  lateFeeMinor?: number;
  currency?: string;
  mode: 'CASH' | 'UPI' | 'CARD' | 'BANK';
  couponId?: string;
  txnId?: string;
  remark?: string;
}

export async function createAdminFinancePayment(payload: CreateAdminFinancePaymentPayload, idempotencyKey: string) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_PAYMENTS_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw new ApiResponseError((res as { message?: string }).message?.trim() || 'Failed to record payment.', {
      errorCode: (res as { errorCode?: string }).errorCode,
      statusCode: (res as { statusCode?: number }).statusCode,
      requestId: (res as { requestId?: string }).requestId,
    });
  }
  return res.data;
}

export async function reverseAdminFinancePayment(paymentId: string, idempotencyKey: string) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_PAYMENTS_API.REVERSE(paymentId), {
    method: 'PATCH',
    idempotencyKey,
  });
  if (!res.success) {
    throw new ApiResponseError((res as { message?: string }).message?.trim() || 'Failed to reverse payment.', {
      errorCode: (res as { errorCode?: string }).errorCode,
      statusCode: (res as { statusCode?: number }).statusCode,
      requestId: (res as { requestId?: string }).requestId,
    });
  }
  return res.data;
}
