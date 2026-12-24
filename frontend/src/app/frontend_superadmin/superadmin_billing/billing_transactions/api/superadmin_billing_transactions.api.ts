// RESPONSIBILITY: Typed API client for billing_transactions wired 1:1 to /api/v1/superadmin/billing/transactions-ledger.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_BILLING_TRANSACTIONS_API } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/config/superadmin_billing_transactions.url_config';
import { billingTransactionsLedgerResponseSchema } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/schemas/superadmin_billing_transactions.schema';
import { BillingTransactionsRequestError } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/utils/SuperadminBillingTransactionsError';

export interface BillingTransactionsFilterParams {
  status?: 'Success' | 'Failed' | 'Refunded' | 'Pending';
  gateway?: 'Razorpay' | 'Stripe' | 'Cashfree' | 'Dynamic UPI QR';
  method?: 'UPI' | 'Card' | 'Netbanking' | 'Direct Transfer';
}

export async function fetchBillingTransactionsLedger(
  filters?: BillingTransactionsFilterParams,
): Promise<ApiResponse<unknown>> {
  const qs = new URLSearchParams();
  if (filters?.status) qs.set('status', filters.status);
  if (filters?.gateway) qs.set('gateway', filters.gateway);
  if (filters?.method) qs.set('method', filters.method);
  const query = qs.toString();
  const url = query
    ? `${SUPERADMIN_BILLING_TRANSACTIONS_API.list}?${query}`
    : SUPERADMIN_BILLING_TRANSACTIONS_API.list;
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (res && typeof res === 'object' && 'success' in res && typeof res.success === 'boolean') {
    if (res.success && res.data !== undefined && res.data !== null) {
      const parsed = billingTransactionsLedgerResponseSchema.safeParse(res.data);
      if (!parsed.success) {
        const maybeStatus = 'statusCode' in res && typeof res.statusCode === 'number' ? res.statusCode : undefined;
        throw new BillingTransactionsRequestError(
          `Invalid transactions ledger contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`,
          maybeStatus,
          'CONTRACT_MISMATCH',
        );
      }
      return { ...res, data: parsed.data };
    }
    return res;
  }
  throw new BillingTransactionsRequestError('Unexpected response envelope from transactions ledger endpoint', 0, 'UNEXPECTED_ENVELOPE');
}
