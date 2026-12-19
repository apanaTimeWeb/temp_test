'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_users/users_directory; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminUsersDirectoryListSkeleton -> route content when ready.
import SuperadminUsersDirectoryListSkeleton from '@/app/frontend_superadmin/superadmin_users/users_directory/components/SuperadminUsersDirectoryListSkeleton';

/** Framework loading boundary delegates directly to the feature-local skeleton component. */
export default function ModuleLoading() {
  return <SuperadminUsersDirectoryListSkeleton />;
}
