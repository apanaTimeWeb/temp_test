import Link from 'next/link';
import { SUPERADMIN_BILLING_INVOICES_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/config/superadmin_billing_invoices.url_config';

export default function SuperadminBillingRootNotFound() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 backdrop-blur">
        <h2 className="text-xl font-bold text-text-primary">Billing View Not Found</h2>
        <p className="mt-2 text-sm text-text-secondary">
          The requested Billing view or configuration could not be located.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={SUPERADMIN_BILLING_INVOICES_ROUTES.SUPERADMIN_BILLING_INVOICES_URLS.PAGE}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors hover:opacity-90"
          >
            Back to Invoices Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
