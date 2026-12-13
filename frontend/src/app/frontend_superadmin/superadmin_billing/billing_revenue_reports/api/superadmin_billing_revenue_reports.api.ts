// RESPONSIBILITY: Typed API client for billing_revenue_reports wired to backend /api/v1/superadmin/billing/outstanding-revenue-reports.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_API } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/config/superadmin_billing_revenue_reports.url_config';

export async function fetchBillingOutstandingReports(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_BILLING_REVENUE_REPORTS_API.list, { method: 'GET' });
}

export async function applyBillingLateFee(
  payload: { invoiceId: string; feeAmountInr: number },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_BILLING_REVENUE_REPORTS_API.applyLateFee, {
    method: 'POST',
    body: JSON.stringify(payload),
    idempotencyKey,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  });
}
