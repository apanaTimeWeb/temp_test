import { ADMIN_FINANCE_REFUNDS_API } from '@/app/frontend_admin/admin_finance/finance_refunds/config/admin_finance_refunds.url_config';
import { AdminFinanceRefundsResponseSchema } from '@/app/frontend_admin/admin_finance/finance_refunds/schemas/AdminFinanceRefundsSchema';
import { apiFetch } from '@/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

const VALID_REFUND_STATUSES = new Set(['pending', 'approved', 'processed', 'rejected']);

function toNonNegInt(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : 0;
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0;
}

function normalizeRefundsEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (env.success === false) {
    const msg = typeof env.message === 'string' && env.message.trim().length > 0 ? env.message : 'Failed to load refunds.';
    throw new Error(msg);
  }
  if (!Array.isArray(env.data)) return rawPayload;
  return {
    ...env,
    data: env.data.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const r = item as Record<string, unknown>;
      const rawStatus = typeof r.status === 'string' ? r.status.trim().toLowerCase() : 'pending';
      const resolvedName = r.studentName ?? r.memberName ?? r.memberId;
      return {
        ...r,
        studentName: displayValue(typeof resolvedName === 'string' ? resolvedName : resolvedName != null ? String(resolvedName) : null),
        depositHeld: r.depositHeld ?? toNonNegInt(r.depositHeldMinor),
        deductionAmount: r.deductionAmount ?? toNonNegInt(r.deductionAmountMinor),
        netRefund: r.netRefund ?? toNonNegInt(r.refundAmountMinor),
        amountUnit: r.amountUnit ?? (r.refundAmountMinor !== undefined ? 'minor' : undefined),
        currencyCode: r.currencyCode ?? r.currency,
        status: VALID_REFUND_STATUSES.has(rawStatus) ? rawStatus : 'pending',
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
}

export async function fetchAdminFinanceRefunds(params?: FetchAdminFinanceRefundsParams) {
  const qs = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') qs.set('branchId', params.branchId);
  if (params?.status && params.status.trim().toLowerCase() !== 'all') qs.set('status', params.status.trim().toUpperCase());
  if (params?.search && params.search.trim()) qs.set('search', params.search.trim());
  const url = qs.toString()
    ? `${ADMIN_FINANCE_REFUNDS_API.LIST}?${qs.toString()}`
    : ADMIN_FINANCE_REFUNDS_API.LIST;
  const payload = await apiFetch<unknown>(url);
  return parseApiResponseData(normalizeRefundsEnvelope(payload), AdminFinanceRefundsResponseSchema);
}

export async function updateAdminFinanceRefundStatus(
  id: string,
  payload: { status: 'APPROVED' | 'PROCESSED' | 'REJECTED'; rejectionReason?: string },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(ADMIN_FINANCE_REFUNDS_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new Error(res.message && res.message.trim().length > 0 ? res.message : 'Failed to update refund status.');
  }
  return res;
}
