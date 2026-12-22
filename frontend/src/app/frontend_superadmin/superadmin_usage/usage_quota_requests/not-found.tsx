// not-found.tsx
import Link from 'next/link';
import { GitBranch, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/config/superadmin_usage_quota_requests.url_config';

export default function SuperadminUsageQuotaRequestsNotFound() {
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center backdrop-blur-xl">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-warning-bg text-warning-text border border-warning-border shadow-lg">
        <GitBranch className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-bold text-text-primary">Quota Request Not Found</h2>
      <p className="mt-1 max-w-md text-xs text-text-secondary leading-relaxed">
        The requested quota modification record does not exist or has already been archived.
      </p>
      <Link
        href={SUPERADMIN_USAGE_QUOTA_REQUESTS_ROUTES.root}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary hover:bg-primary-hover motion-safe:transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Quota Requests
      </Link>
    </div>
  );
}
