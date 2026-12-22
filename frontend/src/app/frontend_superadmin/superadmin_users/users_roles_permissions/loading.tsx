'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_users/users_roles_permissions; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> SuperadminUsersRolesPermissionsListSkeleton -> route content when ready.
import SuperadminUsersRolesPermissionsListSkeleton from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUsersRolesPermissionsListSkeleton';

/** Framework loading boundary delegates directly to the feature-local skeleton component. */
export default function ModuleLoading() {
  return <SuperadminUsersRolesPermissionsListSkeleton />;
}
