'use client';
// error.tsx
// RESPONSIBILITY: Route error boundary with retry capability for Superadmin Security Reports.

import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function SuperadminAnalyticsSecurityReportsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_SECURITY_REPORTS');
  return (
    <div
      className="p-8 sm:p-12 text-center rounded-2xl border border-border bg-danger-bg space-y-4 max-w-lg mx-auto mt-12"
      role="alert"
    >
      <div className="w-12 h-12 mx-auto rounded-2xl bg-danger-bg text-danger-text flex items-center justify-center border border-border">
        <ShieldAlert size={24} aria-hidden="true" />
      </div>
      <h2 className="text-base font-bold text-text-primary">{t('ROUTE_ERROR_TITLE')}</h2>
      <p className="text-xs text-text-secondary leading-relaxed">
        {t('ROUTE_ERROR_BODY')}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        <RotateCcw size={14} aria-hidden="true" />
        <span>{t('ROUTE_ERROR_RETRY')}</span>
      </button>
    </div>
  );
}
