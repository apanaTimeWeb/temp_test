// RESPONSIBILITY: Typed API client for billing_revenue_reports wired 1:1 to /api/v1/superadmin/billing/outstanding-revenue-reports.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_API } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/config/superadmin_billing_revenue_reports.url_config';
import {
  billingLateFeeResponseSchema,
  billingOutstandingProjectionResponseSchema,
} from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/schemas/superadmin_billing_revenue_reports.schema';
import { BillingRevenueReportsRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/utils/SuperadminBillingRevenueReportsError';

export interface BillingOutstandingFilterParams {
  agingBucket?: '0-7d' | '8-30d' | '31-60d' | '60+d';
  status?: 'Overdue' | 'Failed' | 'Partially Paid';
}

export async function fetchBillingOutstandingReports(
  filters?: BillingOutstandingFilterParams,
): Promise<ApiResponse<unknown>> {
  const qs = new URLSearchParams();
  if (filters?.agingBucket) qs.set('agingBucket', filters.agingBucket);
  if (filters?.status) qs.set('status', filters.status);
  const query = qs.toString();
  const url = query
    ? `${SUPERADMIN_BILLING_REVENUE_REPORTS_API.list}?${query}`
    : SUPERADMIN_BILLING_REVENUE_REPORTS_API.list;
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (res.success && res.data !== undefined && res.data !== null) {
      const parsed = billingOutstandingProjectionResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new BillingRevenueReportsRequestError(
          `Invalid outstanding revenue report contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`,
          502,
          'INVALID_CONTRACT',
        );
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  throw new BillingRevenueReportsRequestError('Unexpected response envelope from outstanding revenue endpoint', 502, 'INVALID_ENVELOPE');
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
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (res.success && res.data !== undefined && res.data !== null) {
      const parsed = billingLateFeeResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        throw new BillingRevenueReportsRequestError(
          `Invalid late fee response contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`,
          502,
          'INVALID_CONTRACT',
        );
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  throw new BillingRevenueReportsRequestError('Unexpected response envelope from late fee endpoint', 502, 'INVALID_ENVELOPE');
}
