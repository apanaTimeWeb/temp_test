// RESPONSIBILITY: Not-found state for non-existent library usage routes.
import Link from 'next/link';
import { Gauge, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_USAGE_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/config/superadmin_usage_overview.url_config';

export default function SuperadminUsageOverviewNotFound() {
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center backdrop-blur-xl">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-subtle text-primary-text border border-primary-border shadow-lg">
        <Gauge className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-bold text-text-primary">Resource Metrics Profile Not Found</h2>
      <p className="mt-1 max-w-md text-xs text-text-secondary leading-relaxed">
        The requested tenant quota profile or usage snapshot does not exist or has been archived.
      </p>
      <Link
        href={SUPERADMIN_USAGE_OVERVIEW_ROUTES.root}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary hover:bg-primary-hover motion-safe:transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Usage Overview
      </Link>
    </div>
  );
}
