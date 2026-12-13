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
          <div className="rounded-xl border border-border bg-card p-6 text-xs text-text-secondary">
            Loading quota upgrade requests...
          </div>
        }
      >
        <SuperadminUsageQuotaRequestsMain />
      </Suspense>
    </div>
  );
}
