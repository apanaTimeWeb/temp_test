// RESPONSIBILITY: Route-level not-found boundary for features overview.
'use client';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowLeft, Sliders } from 'lucide-react';
import { SUPERADMIN_FEATURES_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_features/features_overview/config/superadmin_features_overview.url_config';

export default function SuperadminFeaturesOverviewNotFound() {
  const t = useTranslations('SUPERADMIN_FEATURES_OVERVIEW_COPY');
  return (
    <div className="p-8 rounded-2xl border border-border bg-card text-center max-w-md mx-auto my-12 space-y-4">
      <div className="p-3 rounded-full bg-input text-text-secondary border border-border inline-block">
        <Sliders size={28} aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-base font-bold text-text-primary">{t('not_found_title')}</h2>
        <p className="text-xs text-text-secondary mt-1">
          {t('not_found_desc')}
        </p>
      </div>
      <Link
        href={SUPERADMIN_FEATURES_OVERVIEW_ROUTES.PAGE_ROUTE}
        className="min-h-11 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 motion-safe:transition-colors"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        <span>{t('not_found_return')}</span>
      </Link>
    </div>
  );
}
