import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_BILLING_TRANSACTIONS_ROUTES } from '@/app/frontend_superadmin/superadmin_billing/billing_transactions/config/superadmin_billing_transactions.url_config';

export default function SuperadminModuleNotFound() {
  const t = useTranslations('SUPERADMIN_BILLING');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card p-6 text-text-primary" role="status">
      <h1 className="text-xl font-semibold">{t('COPY.MODULE_NOT_FOUND_TITLE')}</h1>
      <p className="mt-2 text-sm text-text-secondary">{t('COPY.MODULE_NOT_FOUND_MESSAGE')}</p>
      <Link
        className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover"
        href={SUPERADMIN_BILLING_TRANSACTIONS_ROUTES.dashboardOverview}
      >
        {t('COPY.BACK_TO_DASHBOARD')}
      </Link>
    </section>
  );
}
