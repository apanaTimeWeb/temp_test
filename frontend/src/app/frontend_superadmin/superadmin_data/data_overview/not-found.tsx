// data_overview/not-found.tsx
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Database, ArrowLeft } from 'lucide-react';
import { SUPERADMIN_DATA_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_data/data_overview/config/superadmin_data_overview.url_config';

export default async function SuperadminDataOverviewNotFound() {
  const t = await getTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
  return (
    <div className="p-8 rounded-xl border border-border bg-card text-center space-y-4 max-w-md mx-auto my-12" data-testid="data_overview-not-found">
      <div className="p-3 rounded-full bg-purple-bg text-purple-text w-fit mx-auto">
        <Database size={24} aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-base font-bold text-text-primary">{t('NOT_FOUND_TITLE')}</h2>
        <p className="text-xs text-text-secondary mt-1">
          {t('NOT_FOUND_BODY')}
        </p>
      </div>
      <Link
        href={SUPERADMIN_DATA_OVERVIEW_ROUTES.root}
        className="inline-flex min-h-11 items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors"
      >
        <ArrowLeft size={13} aria-hidden="true" />
        <span>{t('NOT_FOUND_RETURN')}</span>
      </Link>
    </div>
  );
}
