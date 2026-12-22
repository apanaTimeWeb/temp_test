'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_branches/branches_overview; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminBranchesOverviewListSkeleton -> route content when ready.
import SuperadminBranchesOverviewListSkeleton from '@/app/frontend_superadmin/superadmin_branches/branches_overview/components/SuperadminBranchesOverviewListSkeleton';

/** Framework loading boundary delegates directly to the feature-local skeleton component. */
export default function ModuleLoading() {
  return <SuperadminBranchesOverviewListSkeleton />;
}
