'use client';
// error.tsx
// RESPONSIBILITY: Route error boundary with retry capability for Platform Reports.

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function SuperadminAnalyticsPlatformReportsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  return (
    <div
      className="p-8 sm:p-12 rounded-2xl border border-border bg-danger-bg text-center flex flex-col items-center justify-center space-y-4"
      role="alert"
    >
      <div className="w-12 h-12 rounded-full bg-danger-bg text-danger-text flex items-center justify-center border border-border">
        <AlertTriangle size={24} aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-base sm:text-lg font-bold text-text-primary">
          {t('ROUTE_ERROR_TITLE')}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-text-secondary max-w-md">
          {t('ROUTE_ERROR_BODY')}
        </p>
      </div>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer shadow-card motion-safe:active:scale-95"
      >
        <RotateCcw size={14} aria-hidden="true" />
        <span>{t('ROUTE_ERROR_RETRY')}</span>
      </button>
    </div>
  );
}
