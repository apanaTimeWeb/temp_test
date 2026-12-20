// FLOW: Route/resource miss -> superadmin_settings/settings_library_configuration/not-found.tsx -> localized not-found UI.
/** Responsibility: localized not-found boundary for the owning Superadmin leaf. */
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_ROUTES } from '@/app/frontend_superadmin/superadmin_settings/settings_library_configuration/config/settings_library_configuration.url_config';

export default function ModuleNotFound() {
  const t = useTranslations('SUPERADMIN_SYSTEM');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-xl border border-border bg-card p-6 text-text-primary" role="status">
      <h1 className="text-xl font-semibold">{t('COPY.MODULE_NOT_FOUND_TITLE')}</h1>
      <p className="mt-2 text-sm text-text-secondary">{t('COPY.MODULE_NOT_FOUND_MESSAGE')}</p>
      <Link className="sa-btn-primary mt-4 inline-flex min-h-11 min-w-28 items-center justify-center" href={SUPERADMIN_SETTINGS_LIBRARY_CONFIGURATION_ROUTES.SUPERADMIN_LIBRARIES_SETTINGS_LIBRARY_CONFIGURATION_URLS.DASHBOARD_OVERVIEW} data-testid="superadmin_settings-settings_library_configuration-not-found-dashboard-link">
        {t('COPY.BACK_TO_DASHBOARD')}
      </Link>
    </section>
  );
}
