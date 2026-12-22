'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_usage/usage_overview.
import { SuperadminUsageOverviewListSkeleton } from '@/app/frontend_superadmin/superadmin_usage/usage_overview/components/SuperadminUsageOverviewListSkeleton';

export default function ModuleLoading() {
  return <SuperadminUsageOverviewListSkeleton />;
}
