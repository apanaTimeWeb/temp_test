'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_data/data_restore_operations; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminDataRestoreOperationsSkeleton -> route content when ready.
import { SuperadminDataRestoreOperationsSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsSkeleton';

export default function ModuleLoading() {
  return <SuperadminDataRestoreOperationsSkeleton />;
}
