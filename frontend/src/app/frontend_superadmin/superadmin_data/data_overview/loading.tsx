'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_data/data_overview; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminDataOverviewSkeleton -> route content when ready.
import { SuperadminDataOverviewSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_overview/components/SuperadminDataOverviewSkeleton';

export default function ModuleLoading() {
  return <SuperadminDataOverviewSkeleton />;
}
