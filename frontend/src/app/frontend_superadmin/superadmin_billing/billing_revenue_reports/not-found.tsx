import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/config/superadmin_billing_revenue_reports.url_config';

export default async function SuperadminModuleNotFound() {
  const t = await getTranslations('SUPERADMIN_BILLING_REVENUE_REPORTS');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card p-6 text-text-primary" role="status">
      <h1 className="text-xl font-semibold">{t('NOT_FOUND_TITLE')}</h1>
      <p className="mt-2 text-sm text-text-secondary">{t('NOT_FOUND_MESSAGE')}</p>
      <Link className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover" href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.dashboardOverview}>
        {t('NOT_FOUND_BACK')}
      </Link>
    </section>
  );
}
