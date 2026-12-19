import { ADMIN_ACCOUNTS_FINANCIAL_REPORTS_ROUTES } from '@/app/frontend_admin/admin_accounting/accounts_financial_reports/config/admin_accounts_financial_reports.url_config';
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
        href={ADMIN_ACCOUNTS_FINANCIAL_REPORTS_ROUTES.ROOT}
        className="inline-flex min-h-11 items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus motion-safe:transition-colors"
      >
        {t('SUBMODULE_ACCOUNTS_FINANCIAL_REPORTS')}
      </Link>
    </div>
  );
}
