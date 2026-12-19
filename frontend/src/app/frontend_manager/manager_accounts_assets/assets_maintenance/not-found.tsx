import { MANAGER_ASSETS_MAINTENANCE_ROUTES } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/config/manager_assets_maintenance.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const tUi = await getTranslations('manager.manager_assets_maintenance.ui');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-xl font-semibold text-text-primary">{tUi('asset_maintenance')}</h2>
      <p className="text-sm text-text-secondary">{tUi('no_maintenance_records_found')}</p>
      <Link
        href={MANAGER_ASSETS_MAINTENANCE_ROUTES.root}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {tUi('asset_maintenance')}
      </Link>
    </div>
  );
}
