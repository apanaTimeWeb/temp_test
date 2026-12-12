import { ADMIN_FINANCE_REFUNDS_API } from '@/app/frontend_admin/admin_finance/finance_refunds/config/admin_finance_refunds.url_config';
import { AdminFinanceRefundsResponseSchema } from '@/app/frontend_admin/admin_finance/finance_refunds/schemas/AdminFinanceRefundsSchema';
import { apiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';

const VALID_REFUND_STATUSES = new Set(['pending', 'approved', 'processed', 'rejected']);

function toNonNegInt(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : 0;
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0;
}

function normalizeRefundsEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (!Array.isArray(env.data)) return rawPayload;
  return {
    ...env,
    data: env.data.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const r = item as Record<string, unknown>;
      const rawStatus = typeof r.status === 'string' ? r.status.trim().toLowerCase() : 'pending';
      return {
        ...r,
        studentName: r.studentName ?? r.memberName ?? r.memberId ?? 'Member',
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

export async function fetchAdminFinanceRefunds() {
  const payload = await apiFetch<unknown>(ADMIN_FINANCE_REFUNDS_API.LIST);
  return parseApiResponseData(normalizeRefundsEnvelope(payload), AdminFinanceRefundsResponseSchema);
}

export async function updateAdminFinanceRefundStatus(
  id: string,
  payload: { status: 'APPROVED' | 'PROCESSED' | 'REJECTED'; rejectionReason?: string },
  idempotencyKey?: string
) {
  return apiFetch<unknown>(ADMIN_FINANCE_REFUNDS_API.UPDATE_STATUS(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(payload),
  });
}
