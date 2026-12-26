import { ADMIN_ROUTES } from '@/app/frontend_admin/admin_navigation/navigation_shell/constants/AdminApplicationRoutes';
import { redirect } from 'next/navigation';

export default function FrontendAdminIndexPage() {
  redirect(ADMIN_ROUTES.DASHBOARD_OVERVIEW);
}

