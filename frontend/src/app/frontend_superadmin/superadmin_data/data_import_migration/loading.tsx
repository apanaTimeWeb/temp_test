'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_data/data_import_migration; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminDataImportMigrationSkeleton -> route content when ready.
import { SuperadminDataImportMigrationSkeleton } from '@/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationSkeleton';

export default function ModuleLoading() {
  return <SuperadminDataImportMigrationSkeleton />;
}
