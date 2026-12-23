import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import SuperadminBillingInvoicesScreen from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/components/SuperadminBillingInvoicesScreen';
import { SUPERADMIN_BILLING_INVOICES_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/config/superadmin_billing_invoices.url_config';

type SearchParams = Record<string, string | string[] | undefined>;
function firstValue(value: string | string[] | undefined): string | undefined { return Array.isArray(value) ? value[0] : value; }

export default async function BillingInvoicesRoutePage({ searchParams }: { searchParams?: Promise<SearchParams> | SearchParams }) {
  const query = searchParams ? await searchParams : {};
  const id = firstValue(query.id);
  const filter = firstValue(query.filter);
  const tab = firstValue(query.tab);
  if (tab === 'transactions') {
    redirect(SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.TRANSACTIONS);
  }
  if (tab === 'reports') {
    redirect(SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.REVENUE_REPORTS);
  }
  const tCopy = await getTranslations('SUPERADMIN_BILLING');
  const fallback = <div className="rounded-xl border border-border bg-card p-6 text-text-secondary" role="status">{tCopy('COPY.MODULE_ROUTE_LOADING')}</div>;

  return (
    <div className="min-w-0" data-feature-module="superadmin_billing" data-feature-route="billing_invoices">
      <Suspense fallback={fallback}>
        <SuperadminBillingInvoicesScreen id={id} initialFilter={filter} />
      </Suspense>
    </div>
  );
}
