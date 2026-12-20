import Link from 'next/link';
import { SUPERADMIN_SUPPORT_TICKETS_ROUTES } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';

export default function SuperadminSupportRootNotFound() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6">
        <h2 className="text-xl font-bold text-text-primary">Support View Not Found</h2>
        <p className="mt-2 text-sm text-text-secondary">
          The requested Support view or ticket could not be located.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={SUPERADMIN_SUPPORT_TICKETS_ROUTES.SUPERADMIN_SUPPORT_TICKETS_OVERVIEW_URLS.PAGE}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition hover:opacity-90"
          >
            Back to Support Tickets
          </Link>
        </div>
      </div>
    </div>
  );
}
