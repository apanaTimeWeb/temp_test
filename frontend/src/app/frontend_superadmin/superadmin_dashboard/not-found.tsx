import Link from 'next/link';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

export default function SuperadminDashboardRootNotFound() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-card">
        <h2 className="text-xl font-bold text-text-primary">Dashboard View Not Found</h2>
        <p className="mt-2 text-sm text-text-secondary">
          The requested Dashboard view or configuration could not be located.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.SUPERADMIN_DASHBOARD_OVERVIEW_URLS.PAGE}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors hover:bg-primary-hover"
          >
            Back to Dashboard Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
