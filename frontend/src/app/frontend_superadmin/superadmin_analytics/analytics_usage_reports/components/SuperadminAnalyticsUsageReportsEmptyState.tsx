'use client';
// RESPONSIBILITY: Render empty state fallback when no usage records match active filters.

import React from 'react';
import { Gauge } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function SuperadminAnalyticsUsageReportsEmptyState() {
  const t = useTranslations('SUPERADMIN_ANALYTICS_USAGE_REPORTS');
  return (
    <div
      className="p-8 sm:p-10 rounded-2xl border border-dashed border-border bg-card text-center flex flex-col items-center justify-center space-y-3 shadow-card"
      data-testid="usage-reports-empty-state"
    >
      <div className="w-14 h-14 rounded-2xl bg-success-bg border border-border text-success-text flex items-center justify-center shadow-card">
        <Gauge size={26} aria-hidden="true" />
      </div>
      <div>
        <h3 className="text-base font-bold text-text-primary tracking-tight">{t('EMPTY_TITLE')}</h3>
        <p className="mt-1 text-xs text-text-secondary max-w-sm">
          {t('EMPTY_BODY')}
        </p>
      </div>
    </div>
  );
}
