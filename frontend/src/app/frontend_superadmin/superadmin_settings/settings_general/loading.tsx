'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_settings/settings_general; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminSettingsGeneralListSkeleton -> route content when ready.
import SuperadminSettingsGeneralListSkeleton from '@/app/frontend_superadmin/superadmin_settings/settings_general/components/SuperadminSettingsGeneralListSkeleton';

/** Framework loading boundary delegates directly to the feature-local skeleton component. */
export default function ModuleLoading() {
  return <SuperadminSettingsGeneralListSkeleton />;
}
