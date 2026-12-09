import { ADMIN_FINANCE_PAYMENTS_API } from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import { AdminFinancePaymentsResponseSchema } from '@/app/frontend_admin/admin_finance/finance_payments/schemas/AdminFinancePaymentsSchema';
import { apiFetch } from '@/app/frontend_admin/lib/api';
import { parseApiResponseData } from '@/lib/apiSchema';

const VALID_PAYMENT_MODES = new Set(['cash', 'upi', 'card', 'bank']);

function toNonNegInt(value: unknown): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : 0;
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0;
}

function normalizePaymentsEnvelope(rawPayload: unknown): unknown {
  if (!rawPayload || typeof rawPayload !== 'object') return rawPayload;
  const env = rawPayload as Record<string, unknown>;
  if (!Array.isArray(env.data)) return rawPayload;
  return {
    ...env,
    data: env.data.map((item) => {
      if (!item || typeof item !== 'object') return item;
      const r = item as Record<string, unknown>;
      const rawMode = typeof r.mode === 'string' ? r.mode.trim().toLowerCase() : '';
      return {
        ...r,
        date: r.date ?? r.paymentDate ?? '',
        studentName: r.studentName ?? r.memberName ?? r.memberId ?? 'Member',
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

export async function fetchAdminFinancePayments() {
  const payload = await apiFetch<unknown>(ADMIN_FINANCE_PAYMENTS_API.LIST);
  return parseApiResponseData(normalizePaymentsEnvelope(payload), AdminFinancePaymentsResponseSchema);
}
