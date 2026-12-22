import { ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/config/admin_accounts_daily_settlement.url_config';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

export default async function NotFound() {
  const t = await getTranslations('ADMIN_NAVIGATION');
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="status">
      <h2 className="text-base font-semibold text-text-primary">{t('ROUTE_ERROR_TITLE')}</h2>
      <p className="text-sm text-text-secondary">{t('ROUTE_ERROR_DESCRIPTION')}</p>
      <Link
        href={ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES.root}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {t('SUBMODULE_ACCOUNTS_DAILY_SETTLEMENT')}
      </Link>
    </div>
  );
}
