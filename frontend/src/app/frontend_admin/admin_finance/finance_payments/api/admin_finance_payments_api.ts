import { ADMIN_FINANCE_PAYMENTS_API } from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import { AdminFinancePaymentsResponseSchema } from '@/app/frontend_admin/admin_finance/finance_payments/schemas/AdminFinancePaymentsSchema';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

const VALID_PAYMENT_MODES = new Set(['cash', 'upi', 'card', 'bank']);

function toNonNegInt(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : 0;
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0;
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
      const resolvedName = r.studentName ?? r.memberName ?? r.memberId;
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
  const qs = new URLSearchParams({ limit: '100' });
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') qs.set('branchId', params.branchId);
  if (params?.status && params.status.trim().toLowerCase() !== 'all') qs.set('status', params.status.trim().toUpperCase());
  if (params?.mode && params.mode.trim().toLowerCase() !== 'all') qs.set('mode', params.mode.trim().toUpperCase());
  if (params?.search && params.search.trim()) qs.set('search', params.search.trim());
  const url = `${ADMIN_FINANCE_PAYMENTS_API.LIST}?${qs.toString()}`;
  const payload = await apiFetch<unknown>(url);
  return parseApiResponseData(normalizePaymentsEnvelope(payload), AdminFinancePaymentsResponseSchema);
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
  const env = payload as { success?: boolean; data?: unknown };
  if (!env?.success || !Array.isArray(env.data)) return [];
  return env.data as AdminFineWaiverItem[];
}
