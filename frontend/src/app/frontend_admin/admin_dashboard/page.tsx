// Canonical domain shell: direct submodule routes own all business screens.
import { redirect } from 'next/navigation';
import { ADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';

export default function AdminDashboardPage() {
  redirect(ADMIN_DASHBOARD_OVERVIEW_ROUTES.ROOT);
}
