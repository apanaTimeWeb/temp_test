// not-found.tsx
// RESPONSIBILITY: 404 handler for Superadmin Usage Reports route segments.

import React from 'react';
import Link from 'next/link';
import { Gauge, ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/config/superadmin_analytics_usage_reports.url_config';

export default async function SuperadminAnalyticsUsageReportsNotFound() {
  const t = await getTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS');
  return (
    <div className="p-8 sm:p-12 text-center rounded-2xl border border-border bg-card shadow-card flex flex-col items-center justify-center space-y-4">
      <div className="w-12 h-12 rounded-full bg-success-bg text-success-text flex items-center justify-center">
        <Gauge size={24} aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-lg font-bold text-text-primary">{t('NOT_FOUND_TITLE')}</h2>
        <p className="mt-1 text-xs text-text-secondary">{t('NOT_FOUND_BODY')}</p>
      </div>
      <Link
        href={SUPERADMIN_ANALYTICS_USAGE_REPORTS_ROUTES.root}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-all cursor-pointer"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        <span>{t('NOT_FOUND_BACK')}</span>
      </Link>
    </div>
  );
}
