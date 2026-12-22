'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_libraries/libraries_profile_configuration; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminLibrariesProfileConfigurationListSkeleton -> route content when ready.
import SuperadminLibrariesProfileConfigurationListSkeleton from '@/app/frontend_superadmin/superadmin_libraries/libraries_profile_configuration/components/SuperadminLibrariesProfileConfigurationListSkeleton';

/** Framework loading boundary delegates directly to the feature-local skeleton component. */
export default function ModuleLoading() {
  return <SuperadminLibrariesProfileConfigurationListSkeleton />;
}
