// RESPONSIBILITY: Typed API client for billing_invoices wired to backend /api/v1/superadmin/billing/invoices.
// FLOW: Feature caller -> superadmin_billing_invoices.api.ts -> apiFetch -> backend BillingInvoices controllers
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_BILLING_INVOICES_API } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/config/superadmin_billing_invoices.url_config';
import { BillingInvoicesRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/utils/SuperadminBillingInvoicesError';

export const SUPERADMIN_BILLING_INVOICES_API_CONTRACT_STATUS = {
  status: 'VERIFIED',
  source: 'BACKEND_SUPERADMIN_BILLING_INVOICES',
  networkCallsEnabled: true,
  endpoints: SUPERADMIN_BILLING_INVOICES_API,
} as const;

function toApiEnvelope<T>(res: unknown): ApiResponse<T> {
  if (res && typeof res === 'object' && 'success' in res && typeof (res as { success?: unknown }).success === 'boolean') {
    return res as ApiResponse<T>;
  }
  throw new BillingInvoicesRequestError('Unexpected response envelope from billing invoices endpoint', 502, 'INVALID_ENVELOPE');
}

export async function fetchBillingInvoices(
  params?: Record<string, string | number | boolean | undefined>,
): Promise<ApiResponse<unknown[]>> {
  const qs = params
    ? new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';
  const url = qs ? `${SUPERADMIN_BILLING_INVOICES_API.list}?${qs}` : SUPERADMIN_BILLING_INVOICES_API.list;
  return toApiEnvelope<unknown[]>(await apiFetch<unknown>(url, { method: 'GET' }));
}

export async function fetchBillingInvoiceById(invoiceId: string): Promise<ApiResponse<unknown>> {
  return toApiEnvelope<unknown>(await apiFetch<unknown>(SUPERADMIN_BILLING_INVOICES_API.detail(invoiceId), { method: 'GET' }));
}

export async function fetchPaymentFailurePolicy(): Promise<ApiResponse<unknown>> {
  return toApiEnvelope<unknown>(await apiFetch<unknown>(SUPERADMIN_BILLING_INVOICES_API.failurePolicy, { method: 'GET' }));
}

export async function fetchBillingInvoiceLibraries(): Promise<ApiResponse<unknown[]>> {
  return toApiEnvelope<unknown[]>(await apiFetch<unknown>(SUPERADMIN_BILLING_INVOICES_API.libraries, { method: 'GET' }));
}

export async function createBillingInvoice(payload: Record<string, unknown>, idempotencyKey: string): Promise<ApiResponse<unknown>> {
  return toApiEnvelope<unknown>(
    await apiFetch<unknown>(SUPERADMIN_BILLING_INVOICES_API.create, {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    }),
  );
}

export async function updateBillingInvoice(
  invoiceId: string,
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return toApiEnvelope<unknown>(
    await apiFetch<unknown>(SUPERADMIN_BILLING_INVOICES_API.update(invoiceId), {
      method: 'PATCH',
      body: JSON.stringify(payload),
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    }),
  );
}

export async function issueCreditNote(payload: Record<string, unknown>, idempotencyKey: string): Promise<ApiResponse<unknown>> {
  return toApiEnvelope<unknown>(
    await apiFetch<unknown>(SUPERADMIN_BILLING_INVOICES_API.creditNotes, {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    }),
  );
}

export async function updatePaymentFailurePolicy(
  payload: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return toApiEnvelope<unknown>(
    await apiFetch<unknown>(SUPERADMIN_BILLING_INVOICES_API.failurePolicy, {
      method: 'PUT',
      body: JSON.stringify(payload),
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    }),
  );
}

export async function runAutoInvoiceGeneration(
  payload: { billingMonth?: string; dryRun?: boolean },
  idempotencyKey: string,
): Promise<ApiResponse<unknown>> {
  return toApiEnvelope<unknown>(
    await apiFetch<unknown>(SUPERADMIN_BILLING_INVOICES_API.autoGenerate, {
      method: 'POST',
      body: JSON.stringify(payload),
      idempotencyKey,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    }),
  );
}
