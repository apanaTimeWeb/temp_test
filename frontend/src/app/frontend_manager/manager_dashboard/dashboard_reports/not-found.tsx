import { MANAGER_DASHBOARD_REPORTS_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/config/manager_dashboard_reports.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const tManagerUi = await getTranslations('manager.manager_reports.ui');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-page-title font-semibold text-text-primary">{tManagerUi('unable_to_load_reports')}</h2>
      <p className="text-body text-text-secondary">{tManagerUi('no_report_data_available')}</p>
      <Link
        href={MANAGER_DASHBOARD_REPORTS_ROUTES.REPORTS}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-body font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {tManagerUi('reports')}
      </Link>
    </div>
  );
}
