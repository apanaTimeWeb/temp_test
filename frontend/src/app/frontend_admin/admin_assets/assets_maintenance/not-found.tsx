// RESPONSIBILITY: Route-level not-found view for admin assets maintenance viewer.
// FLOW: Next.js notFound -> not-found.tsx

import { ADMIN_ASSETS_MAINTENANCE_ROUTES } from '@/app/frontend_admin/admin_assets/assets_maintenance/config/admin_assets_maintenance.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const t = await getTranslations('ADMIN_NAVIGATION');
  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center"
      role="status"
    >
      <h2 className="text-base font-semibold text-text-primary">{t('ROUTE_ERROR_TITLE')}</h2>
      <p className="text-sm text-text-secondary">{t('ROUTE_ERROR_DESCRIPTION')}</p>
      <Link
        href={ADMIN_ASSETS_MAINTENANCE_ROUTES.root}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {t('SUBMODULE_ASSETS_MAINTENANCE')}
      </Link>
    </div>
  );
}
