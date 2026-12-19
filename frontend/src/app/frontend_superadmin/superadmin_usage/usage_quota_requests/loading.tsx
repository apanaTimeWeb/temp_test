'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_usage/usage_quota_requests.
import { SuperadminUsageQuotaRequestsListSkeleton } from '@/app/frontend_superadmin/superadmin_usage/usage_quota_requests/components/SuperadminUsageQuotaRequestsListSkeleton';

export default function ModuleLoading() {
  return <SuperadminUsageQuotaRequestsListSkeleton />;
}
