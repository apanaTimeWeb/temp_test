// RESPONSIBILITY: Typed API client for billing_transactions wired to backend /api/v1/superadmin/billing/transactions-ledger.
import { apiFetch, type ApiResponse } from '@/lib/api';
import { SUPERADMIN_BILLING_TRANSACTIONS_API } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/config/superadmin_billing_transactions.url_config';
import { billingTransactionsLedgerResponseSchema } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/schemas/superadmin_billing_transactions.schema';

export async function fetchBillingTransactionsLedger(): Promise<ApiResponse<unknown>> {
  const res = await apiFetch<unknown>(SUPERADMIN_BILLING_TRANSACTIONS_API.list, { method: 'GET' });
  if (res && typeof res === 'object' && 'success' in res && res.success && res.data !== undefined && res.data !== null) {
    const parsed = billingTransactionsLedgerResponseSchema.safeParse(res.data);
    if (!parsed.success) {
      throw new Error(`Invalid transactions ledger contract: ${parsed.error.issues[0]?.message ?? 'schema mismatch'}`);
    }
    return { ...res, data: parsed.data };
  }
  return res;
}
