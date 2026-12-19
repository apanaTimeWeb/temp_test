'use client';
import { reportAdminError } from '@/lib/errorMonitoring';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('ADMIN_DASHBOARD');
  useEffect(() => {
    reportAdminError(error, {
      module: 'admin_dashboard/dashboard_overview',
      digest: error.digest,
    });
  }, [error]);
  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center rounded-2xl border border-danger bg-danger-bg"
      role="alert"
    >
      <h2 className="text-base font-semibold text-text-primary">{t('ROUTE_ERROR_TITLE')}</h2>
      <p className="text-sm text-text-secondary max-w-md break-words">
        {t('ROUTE_ERROR_DESCRIPTION')}
      </p>
      <button
        type="button"
        data-testid="admin_dashboard_dashboard_overview-error-control-001"
        onClick={reset}
        className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {t('ROUTE_ERROR_RETRY')}
      </button>
    </div>
  );
}
