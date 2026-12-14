import Link from 'next/link';
import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/config/superadmin_analytics_platform_reports.url_config';

export default function SuperadminAnalyticsRootNotFound() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 backdrop-blur">
        <h2 className="text-xl font-bold text-text-primary">Analytics View Not Found</h2>
        <p className="mt-2 text-sm text-text-secondary">
          The requested Analytics view or configuration could not be located.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTES.root}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors hover:opacity-90"
          >
            Back to Analytics Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
