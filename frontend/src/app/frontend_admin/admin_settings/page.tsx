// Canonical domain shell: direct submodule routes own all business screens.
import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import { redirect } from 'next/navigation';

export default function AdminSettingsPage() {
  redirect(ADMIN_ROUTES.SETTINGS_PROFILE);
}
