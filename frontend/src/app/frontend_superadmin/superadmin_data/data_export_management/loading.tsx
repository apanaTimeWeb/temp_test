'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_data/data_export_management; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminDataExportManagementSkeleton -> route content when ready.
import { SuperadminDataExportManagementSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_export_management/components/SuperadminDataExportManagementSkeleton';

export default function ModuleLoading() {
  return <SuperadminDataExportManagementSkeleton />;
}
