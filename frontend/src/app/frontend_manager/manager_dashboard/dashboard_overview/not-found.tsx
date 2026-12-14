import { MANAGER_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const tManagerUi = await getTranslations('manager.manager_dashboard.ui');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-page-title font-semibold text-text-primary">{tManagerUi('dashboard_unavailable')}</h2>
      <p className="text-body text-text-secondary">{tManagerUi('dashboard_data_unavailable')}</p>
      <Link
        href={MANAGER_DASHBOARD_OVERVIEW_ROUTES.DASHBOARD}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-body font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {tManagerUi('manager_dashboard')}
      </Link>
    </div>
  );
}
