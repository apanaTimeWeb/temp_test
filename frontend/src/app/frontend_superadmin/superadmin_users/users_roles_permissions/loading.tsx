'use client';

// RESPONSIBILITY: Render the route loading state for superadmin_users/users_roles_permissions; it does not fetch or mutate business data.
// FLOW: App Router pending state -> loading.tsx -> loading UI -> route content when ready.
import { SuperadminPageLoader } from '@/app/frontend_superadmin/components/SuperadminLoader';
import { useTranslations } from 'next-intl';
/** Framework loading boundary delegates to the feature-local skeleton component. */
import SuperadminUsersRolesPermissionsListSkeleton from '@/app/frontend_superadmin/superadmin_users/users_roles_permissions/components/SuperadminUsersRolesPermissionsListSkeleton';

export default function ModuleLoading() {
  const t = useTranslations('SUPERADMIN_USERS');
  return (
    <SuperadminPageLoader
      size="md"
      icon="user-cog"
      variant="contra"
      label={t('COPY.LOADING_MODULE')}
    />
  );
}
