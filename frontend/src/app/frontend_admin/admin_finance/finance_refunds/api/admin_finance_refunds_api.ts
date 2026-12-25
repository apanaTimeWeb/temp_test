import { ADMIN_FINANCE_REFUNDS_API } from '@/app/frontend_admin/admin_finance/finance_refunds/config/admin_finance_refunds.url_config';
import { AdminFinanceRefundsResponseSchema } from '@/app/frontend_admin/admin_finance/finance_refunds/schemas/AdminFinanceRefundsSchema';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

const VALID_REFUND_STATUSES = new Set(['pending', 'approved', 'processed', 'rejected']);

function normalizeRefundStatus(rawStatus: unknown): 'pending' | 'approved' | 'processed' | 'rejected' {
  if (typeof rawStatus !== 'string') return 'pending';
  const normalized = rawStatus.trim().toLowerCase();
  if (normalized === 'disbursed') return 'processed';
  if (normalized === 'requested') return 'pending';
  return VALID_REFUND_STATUSES.has(normalized)
    ? (normalized as 'pending' | 'approved' | 'processed' | 'rejected')
    : 'pending';
}

function toNonNegInt(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value.trim()) : NaN;
  const trunc = Number.isFinite(n) && n >= 0 ? Math.trunc(n) : NaN;
  return Number.isSafeInteger(trunc) ? trunc : 0;
}

function normalizeRefundsEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (env.success === false) {
    const msg = typeof env.message === 'string' && env.message.trim().length > 0 ? env.message : 'Failed to load refunds.';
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
      const resolvedName = r.studentName ?? r.memberName;
      return {
        ...r,
        studentName: displayValue(typeof resolvedName === 'string' ? resolvedName : resolvedName != null ? String(resolvedName) : null),
        smartId: typeof r.smartId === 'string' ? r.smartId : (typeof r.memberCode === 'string' ? r.memberCode : undefined),
        branchId: typeof r.branchId === 'string' ? r.branchId : undefined,
        branchName: typeof r.branchName === 'string' ? r.branchName : undefined,
        studentPhone: typeof r.studentPhone === 'string' ? r.studentPhone : (typeof r.phone === 'string' ? r.phone : undefined),
        studentEmail: typeof r.studentEmail === 'string' ? r.studentEmail : (typeof r.email === 'string' ? r.email : undefined),
        createdAt: typeof r.createdAt === 'string' ? r.createdAt : undefined,
        depositHeld: r.depositHeld ?? toNonNegInt(r.depositHeldMinor),
        deductionAmount: r.deductionAmount ?? toNonNegInt(r.deductionAmountMinor),
        netRefund: r.netRefund ?? toNonNegInt(r.refundAmountMinor),
        amountUnit: r.amountUnit ?? (r.refundAmountMinor !== undefined ? 'minor' : undefined),
        currencyCode: r.currencyCode ?? r.currency,
        status: normalizeRefundStatus(r.status),
        exitDate: r.exitDate ?? undefined,
        rejectionReason: r.rejectionReason ?? undefined,
        processedDate: r.processedDate ?? undefined,
        paymentMethod: r.paymentMethod ?? undefined,
      };
    }),
  };
}

export interface FetchAdminFinanceRefundsParams {
  branchId?: string;
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
}

export async function fetchAdminFinanceRefunds(params?: FetchAdminFinanceRefundsParams) {
  const limit = params?.limit ?? 100;
  const fetchOne = async (page: number) => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (params?.branchId && params.branchId.toUpperCase() !== 'ALL') qs.set('branchId', params.branchId);
    if (params?.status && params.status.trim().toLowerCase() !== 'all') qs.set('status', params.status.trim().toUpperCase());
    if (params?.search && params.search.trim()) qs.set('search', params.search.trim());
    if (params?.dateFrom && params.dateFrom.trim()) qs.set('dateFrom', params.dateFrom.trim());
    if (params?.dateTo && params.dateTo.trim()) qs.set('dateTo', params.dateTo.trim());
    const payload = await apiFetch<unknown>(`${ADMIN_FINANCE_REFUNDS_API.LIST}?${qs.toString()}`);
    const meta = payload && typeof payload === 'object' && 'meta' in payload ? (payload as { meta?: { total?: number; totalPages?: number } }).meta : undefined;
    return { items: parseApiResponseData(normalizeRefundsEnvelope(payload), AdminFinanceRefundsResponseSchema), meta };
  };
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((r) => [String(r.id), r]));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  for (let p = 2; p <= totalPages; p++) {
    for (const r of (await fetchOne(p)).items) byId.set(String(r.id), r);
  }
  return Array.from(byId.values());
}

export async function updateAdminFinanceRefundStatus(
  id: string,
  payload: {
    status: 'APPROVED' | 'PROCESSED' | 'REJECTED';
    rejectionReason?: string;
    paymentMethod?: string;
    transactionUtr?: string;
    beneficiaryAccount?: string;
    receiptNumber?: string;
    notes?: string;
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_REFUNDS_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new ApiResponseError(
      res.message && res.message.trim().length > 0 ? res.message : 'Failed to update refund status.',
      {
        errorCode: res.errorCode,
        statusCode: res.statusCode,
        requestId: res.requestId,
      },
    );
  }
  return res;
}

export async function createAdminFinanceRefund(
  payload: {
    branchId: string;
    memberId: string;
    paymentId?: string;
    securityDepositId?: string;
    exitDate?: string;
    depositHeldMinor?: number;
    deductionAmountMinor?: number;
    refundAmountMinor: number;
    currency?: string;
    reason: string;
    paymentMethod?: string;
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_REFUNDS_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new ApiResponseError(res.message?.trim() || 'Failed to create refund claim.', {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
    });
  }
  if (!res.data) {
    throw new ApiResponseError('Failed to create refund claim.', { requestId: res.requestId });
  }
  return res.data;
}
