'use client';
// RESPONSIBILITY: Standard error boundary for Superadmin Usage Overview sub-module.
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function SuperadminUsageOverviewError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('SUPERADMIN_USAGE_OVERVIEW');
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center backdrop-blur-xl" role="alert">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-bg text-danger-text border border-danger-border shadow-lg">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-base font-bold text-text-primary">{t('route_error_title')}</h2>
      <p className="mt-1 max-w-md text-xs text-text-secondary leading-relaxed">
        {t('route_error_desc')}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary shadow-md hover:bg-primary-hover cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        {t('route_error_retry')}
      </button>
    </div>
  );
}
