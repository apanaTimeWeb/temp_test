// RESPONSIBILITY: Typed API client for billing_transactions wired to backend /api/v1/superadmin/billing/transactions-ledger.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_BILLING_TRANSACTIONS_API } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/config/superadmin_billing_transactions.url_config';

export async function fetchBillingTransactionsLedger(): Promise<ApiResponse<unknown>> {
  return apiFetch<unknown>(SUPERADMIN_BILLING_TRANSACTIONS_API.list, { method: 'GET' });
}
