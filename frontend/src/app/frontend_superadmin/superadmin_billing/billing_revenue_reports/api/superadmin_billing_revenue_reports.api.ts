// RESPONSIBILITY: Typed API client for billing_revenue_reports wired to backend /api/v1/superadmin/billing/outstanding-revenue-reports.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_API } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/config/superadmin_billing_revenue_reports.url_config';
import {
  billingLateFeeResponseSchema,
  billingOutstandingProjectionResponseSchema,
} from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/schemas/superadmin_billing_revenue_reports.schema';

export async function fetchBillingOutstandingReports(): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(SUPERADMIN_BILLING_REVENUE_REPORTS_API.list, { method: 'GET' });
  if (res && typeof res === 'object' && 'success' in res && res.success && res.data !== undefined && res.data !== null) {
    const parsed = billingOutstandingProjectionResponseSchema.safeParse(res.data);
    if (!parsed.success) {
      throw new Error(`Invalid outstanding revenue report contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return { ...res, data: parsed.data };
  }
  return res;
}

export async function applyBillingLateFee(
  payload: { invoiceId: string; feeAmountInr: number },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(SUPERADMIN_BILLING_REVENUE_REPORTS_API.applyLateFee, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
  if (res && typeof res === 'object' && 'success' in res && res.success && res.data !== undefined && res.data !== null) {
    const parsed = billingLateFeeResponseSchema.safeParse(res.data);
    if (!parsed.success) {
      throw new Error(`Invalid late fee response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return { ...res, data: parsed.data };
  }
  return res;
}
