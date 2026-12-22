// src/app/frontend_superadmin/superadmin_integrations/integrations_overview/not-found.tsx
// RESPONSIBILITY: Next.js App Router route-level 404 handler.
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SUPERADMIN_INTEGRATIONS_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_integrations/integrations_overview/config/superadmin_integrations_overview.url_config';

export default async function NotFound() {
  const t = await getTranslations('SUPERADMIN_INTEGRATIONS.COPY');
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-border bg-card">
      <h2 className="text-lg font-bold text-text-primary">{t('NOT_FOUND_TITLE')}</h2>
      <p className="mt-1 text-xs text-text-secondary">{t('NOT_FOUND_BODY')}</p>
      <Link
        href={SUPERADMIN_INTEGRATIONS_OVERVIEW_ROUTES.root}
        className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors"
      >
        {t('NOT_FOUND_RETURN')}
      </Link>
    </div>
  );
}
