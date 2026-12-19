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
  const t = useTranslations('ADMIN_FINANCE_ERRORS');
  useEffect(() => {
    reportAdminError(error, { module: 'admin_finance/finance_payments', digest: error.digest });
  }, [error]);
  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-8 text-center"
      role="alert"
    >
      <h2 className="text-base font-semibold text-text-primary">{t('TITLE')}</h2>
      <p className="text-sm text-text-secondary max-w-md">{t('DESCRIPTION')}</p>
      <button
        type="button"
        data-testid="admin_finance_finance_payments-error-control-001"
        onClick={reset}
        className="min-h-11 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {t('RETRY')}
      </button>
    </div>
  );
}
