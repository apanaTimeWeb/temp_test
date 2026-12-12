import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/config/superadmin_billing_revenue_reports.url_config';

export default function SuperadminModuleNotFound() {
  const t = useTranslations('SUPERADMIN_BILLING');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-xl border border-border bg-card p-6 text-primary" role="status">
      <h1 className="text-xl font-semibold">{t('COPY.MODULE_NOT_FOUND_TITLE')}</h1>
      <p className="mt-2 text-sm text-secondary">{t('COPY.MODULE_NOT_FOUND_MESSAGE')}</p>
      <Link className="sa-btn-primary mt-4 inline-flex" href={SUPERADMIN_BILLING_REVENUE_REPORTS_ROUTES.dashboardOverview}>
        {t('COPY.BACK_TO_DASHBOARD')}
      </Link>
    </section>
  );
}
