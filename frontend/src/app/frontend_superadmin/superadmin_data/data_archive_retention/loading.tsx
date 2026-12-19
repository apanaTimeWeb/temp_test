'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_data/data_archive_retention; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminDataArchiveRetentionSkeleton -> route content when ready.
import { SuperadminDataArchiveRetentionSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionSkeleton';

export default function ModuleLoading() {
  return <SuperadminDataArchiveRetentionSkeleton />;
}
