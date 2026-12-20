// FLOW: Route/resource miss -> superadmin_system/system_health_overview/not-found.tsx -> localized not-found UI.
/** Responsibility: localized not-found boundary for the owning Superadmin leaf. */
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_system/system_health_overview/config/superadmin_system_health_overview.url_config';
/**
 * Performs the superadmin module not found operation within system health overview; inputs and outputs follow the declared TypeScript contract.
 */
export default function SuperadminModuleNotFound() {
  const t = useTranslations('SUPERADMIN_SYSTEM_HEALTH');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-xl border border-border bg-card p-6 text-text-primary" role="status">
      <h1 className="text-xl font-semibold">{t('COPY.MODULE_NOT_FOUND_TITLE')}</h1>
      <p className="mt-2 text-sm text-text-secondary">{t('COPY.MODULE_NOT_FOUND_MESSAGE')}</p>
      <Link className="sa-btn-primary mt-4 inline-flex min-h-11 items-center" href={SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_ROUTES.SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_URLS.DASHBOARD_OVERVIEW} data-testid="superadmin-system-health-overview-not-found-dashboard-link">{t('COPY.BACK_TO_DASHBOARD')}</Link>
    </section>
  );
}
