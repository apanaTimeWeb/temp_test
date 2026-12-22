import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import SuperadminBillingTransactionsLedger from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/components/SuperadminBillingTransactionsLedger';

export default async function BillingTransactionsRoutePage() {
  const tCopy = await getTranslations('SUPERADMIN_BILLING');
  return (
    <div className="min-w-0" data-feature-module="superadmin_billing" data-feature-route="billing_transactions">
      <Suspense fallback={<div className="rounded-xl border border-border bg-card p-6 text-text-secondary" role="status">{tCopy('COPY.MODULE_ROUTE_LOADING')}</div>}>
        <SuperadminBillingTransactionsLedger />
      </Suspense>
    </div>
  );
}
