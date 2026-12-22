'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_data/data_backup_operations; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminDataBackupOperationsSkeleton -> route content when ready.
import { SuperadminDataBackupOperationsSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_backup_operations/components/SuperadminDataBackupOperationsSkeleton';

export default function ModuleLoading() {
  return <SuperadminDataBackupOperationsSkeleton />;
}
