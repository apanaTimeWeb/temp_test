import Link from 'next/link';
import { SUPERADMIN_BRANCHES_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_branches/branches_overview/config/superadmin_branches_overview.url_config';

export default function SuperadminBranchesRootNotFound() {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-card">
        <h2 className="text-xl font-bold text-text-primary">Branches View Not Found</h2>
        <p className="mt-2 text-sm text-text-secondary">
          The requested Branches view or configuration could not be located.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href={SUPERADMIN_BRANCHES_OVERVIEW_ROUTES.SUPERADMIN_BRANCHES_OVERVIEW_URLS.BRANCHES_LIST}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors hover:bg-primary-hover"
          >
            Back to Branches Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
