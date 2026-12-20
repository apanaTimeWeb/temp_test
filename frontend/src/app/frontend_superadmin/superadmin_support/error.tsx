'use client';

import Link from 'next/link';
import { SUPERADMIN_SUPPORT_TICKETS_ROUTES } from '@/app/frontend_superadmin/superadmin_support/support_tickets/config/superadmin_support_tickets.url_config';

export default function SuperadminSupportRootError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-danger-bg p-6">
        <h2 className="text-xl font-bold text-danger-text">Support Domain Error</h2>
        <p className="mt-2 text-sm text-text-secondary">
          An error occurred in the Superadmin Support workspace.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition hover:opacity-90"
          >
            Try Again
          </button>
          <Link
            href={SUPERADMIN_SUPPORT_TICKETS_ROUTES.SUPERADMIN_SUPPORT_TICKETS_OVERVIEW_URLS.PAGE}
            className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary motion-safe:transition hover:bg-floating"
          >
            Return to Support Tickets
          </Link>
        </div>
      </div>
    </div>
  );
}
