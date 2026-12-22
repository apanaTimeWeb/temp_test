'use client';

import Link from 'next/link';
import { SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_subscriptions/subscriptions_overview/config/superadmin_subscriptions_overview.url_config';

export default function SuperadminSubscriptionsRootError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 backdrop-blur">
        <h2 className="text-xl font-bold text-danger-text">Subscriptions Domain Error</h2>
        <p className="mt-2 text-sm text-text-secondary">
          An error occurred in the Superadmin Subscriptions workspace.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition hover:bg-primary-hover cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href={SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_ROUTES.SUPERADMIN_SUBSCRIPTIONS_OVERVIEW_URLS.PAGE}
            className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-text-primary motion-safe:transition hover:bg-surface-hover"
          >
            Return to Subscriptions
          </Link>
        </div>
      </div>
    </div>
  );
}
