import Link from 'next/link';
import { SUPERADMIN_USAGE_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/config/superadmin_usage_overview.url_config';

export default function SuperadminUsageRootNotFound() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6">
        <h2 className="text-xl font-bold text-text-primary">Usage View Not Found</h2>
        <p className="mt-2 text-sm text-text-secondary">
          The requested Usage metrics or quota request could not be located.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={SUPERADMIN_USAGE_OVERVIEW_ROUTES.root}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition hover:opacity-90"
          >
            Back to Usage Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
