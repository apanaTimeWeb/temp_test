import { Suspense } from 'react';
import { SuperadminUsageQuotaRequestsMain } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsMain';

export default function SuperadminUsageQuotaRequestsPage() {
  return (
    <div
      className="min-w-0"
      data-feature-module="superadmin_usage"
      data-feature-route="usage_quota_requests"
    >
      <Suspense
        fallback={
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 p-6 text-xs text-slate-600 dark:text-slate-400">
            Loading quota upgrade requests...
          </div>
        }
      >
        <SuperadminUsageQuotaRequestsMain />
      </Suspense>
    </div>
  );
}
