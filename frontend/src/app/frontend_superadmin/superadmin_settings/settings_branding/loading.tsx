'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_settings/settings_branding; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminSettingsBrandingListSkeleton -> route content when ready.
import SuperadminSettingsBrandingListSkeleton from '@/app/frontend_superadmin/superadmin_settings/settings_branding/components/SuperadminSettingsBrandingListSkeleton';

/** Framework loading boundary delegates directly to the feature-local skeleton component. */
export default function ModuleLoading() {
  return <SuperadminSettingsBrandingListSkeleton />;
}
