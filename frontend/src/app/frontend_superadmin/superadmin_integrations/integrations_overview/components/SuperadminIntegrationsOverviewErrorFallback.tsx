// components/SuperadminIntegrationsOverviewErrorFallback.tsx
// RESPONSIBILITY: Display error boundary fallback matching app shell with retry CTA.
// DATA FLOW: Error state -> SuperadminIntegrationsOverviewErrorFallback -> user retry action.
'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

interface SuperadminIntegrationsOverviewErrorFallbackProps {
  error?: Error;
  reset?: () => void;
}

export const SuperadminIntegrationsOverviewErrorFallback: React.FC<
  SuperadminIntegrationsOverviewErrorFallbackProps
> = ({ reset }) => {
  const t = useTranslations('SUPERADMIN_INTEGRATIONS');
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-border bg-danger-bg p-10 text-center shadow-xl"
      data-testid="superadmin-integrations-error-fallback"
      role="alert"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-card text-danger-text border border-border mb-3">
        <AlertTriangle size={24} strokeWidth={2} aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-text-primary">{t('COPY.ERROR_TITLE')}</h3>
      <p className="mt-1 max-w-md text-xs text-text-secondary leading-relaxed">
        {t('COPY.ERROR_BODY')}
      </p>
      {reset && (
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-semibold text-on-primary cursor-pointer motion-safe:transition-colors min-w-28 justify-center"
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>{t('COPY.ERROR_RETRY')}</span>
        </button>
      )}
    </div>
  );
};
