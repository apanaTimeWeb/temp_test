// FLOW: Route/resource miss -> superadmin_dashboard/dashboard_overview/not-found.tsx -> localized not-found UI.
/** Responsibility: localized not-found boundary for the owning Superadmin leaf. */
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { FileQuestion, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

/**
 * Performs the superadmin module not found operation within dashboard overview.
 */
export default async function SuperadminModuleNotFound() {
  const t = await getTranslations('SUPERADMIN_DASHBOARD');
  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-card" role="status">
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2.5 rounded-xl bg-info-bg border border-border text-info-text">
          <FileQuestion size={22} aria-hidden="true" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-text-primary">{t('COPY.MODULE_NOT_FOUND_TITLE')}</h1>
      </div>
      <p className="mt-2 text-xs sm:text-sm text-text-secondary leading-relaxed">{t('COPY.MODULE_NOT_FOUND_MESSAGE')}</p>
      <Link
        className="inline-flex items-center gap-2 min-h-11 px-4 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-xs font-bold shadow-card motion-safe:transition-all motion-safe:hover:scale-105 cursor-pointer mt-5"
        href={SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.SUPERADMIN_DASHBOARD_OVERVIEW_URLS.PAGE}
        data-testid="superadmin-dashboard-overview-not-found-dashboard-link"
      >
        <ArrowLeft size={14} className="text-on-primary" aria-hidden="true" />
        <span>{t('COPY.BACK_TO_DASHBOARD')}</span>
      </Link>
    </section>
  );
}
