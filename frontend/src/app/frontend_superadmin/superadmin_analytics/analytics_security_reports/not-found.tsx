// not-found.tsx
// RESPONSIBILITY: 404 state for unmatched routes within Superadmin Security Reports.

import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/config/superadmin_analytics_security_reports.url_config';

export default async function SuperadminAnalyticsSecurityReportsNotFound() {
  const t = await getTranslations('SUPERADMIN_ANALYTICS_SECURITY_REPORTS');
  return (
    <div className="p-8 sm:p-12 text-center rounded-2xl border border-border bg-card space-y-4 max-w-lg mx-auto mt-12">
      <div className="w-12 h-12 mx-auto rounded-2xl bg-input text-text-secondary flex items-center justify-center border border-border">
        <ShieldAlert size={24} aria-hidden="true" />
      </div>
      <h2 className="text-base font-bold text-text-primary">{t('NOT_FOUND_TITLE')}</h2>
      <p className="text-xs text-text-secondary leading-relaxed">
        {t('NOT_FOUND_BODY')}
      </p>
      <Link
        href={SUPERADMIN_ANALYTICS_SECURITY_REPORTS_ROUTES.root}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        <span>{t('NOT_FOUND_BACK')}</span>
      </Link>
    </div>
  );
}
