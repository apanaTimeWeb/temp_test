// data_overview/error.tsx
'use client';

import React, { useEffect } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { logger } from '@/lib/logger';

export default function SuperadminDataOverviewError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
  useEffect(() => {
    logger.error('DataOverviewRouteError', error);
  }, [error]);

  return (
    <div
      className="p-8 rounded-xl border border-border bg-danger-bg text-center space-y-4 max-w-lg mx-auto my-12"
      data-testid="data_overview-route-error"
      role="alert"
    >
      <div className="p-3 rounded-full bg-danger-bg text-danger-text border border-border w-fit mx-auto">
        <AlertCircle size={28} aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-base font-bold text-text-primary">{t('ROUTE_ERROR_TITLE')}</h2>
        <p className="text-xs text-text-secondary mt-1">
          {t('ROUTE_ERROR_BODY')}
        </p>
      </div>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors motion-safe:active:scale-[0.98] cursor-pointer"
      >
        <RefreshCw size={13} aria-hidden="true" />
        <span>{t('ERR_RETRY')}</span>
      </button>
    </div>
  );
}
