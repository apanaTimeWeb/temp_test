import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import SuperadminBillingOutstandingRevenueReports from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/components/SuperadminBillingOutstandingRevenueReports';

export default async function BillingRevenueReportsRoutePage() {
  const tCopy = await getTranslations('SUPERADMIN_BILLING');
  return (
    <div className="min-w-0" data-feature-module="superadmin_billing" data-feature-route="billing_revenue_reports">
      <Suspense fallback={<div className="rounded-xl border border-border bg-card p-6 text-text-secondary" role="status">{tCopy('COPY.MODULE_ROUTE_LOADING')}</div>}>
        <SuperadminBillingOutstandingRevenueReports />
      </Suspense>
    </div>
  );
}
