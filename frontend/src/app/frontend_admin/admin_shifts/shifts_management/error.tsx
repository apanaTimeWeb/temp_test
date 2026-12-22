'use client';

import { reportAdminError } from '@/lib/errorMonitoring';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function AdminShiftsManagementError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('ADMIN_SHIFTS');

  useEffect(() => {
    reportAdminError(error, { module: 'admin_shifts/shifts_management', digest: error.digest });
  }, [error]);

  return (
    <div
      role="alert"
      className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-8 text-center"
    >
      <h2 className="text-base font-semibold text-text-primary">{t('errorTitle')}</h2>
      <p className="text-sm text-text-secondary max-w-md">{t('errorDescription')}</p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        {t('retry')}
      </button>
    </div>
  );
}
