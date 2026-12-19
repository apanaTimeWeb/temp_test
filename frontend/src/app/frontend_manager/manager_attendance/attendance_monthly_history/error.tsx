'use client';
// RESPONSIBILITY: Route-level error boundary for Monthly Attendance History with structured logging and retry.

import { reportAdminError } from '@/lib/errorMonitoring';
import { logger } from '@/lib/logger';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ManagerAttendanceMonthlyHistoryError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tManagerErr = useTranslations('manager.manager_attendance_monthly_history.errors');

  useEffect(() => {
    logger.error('manager_attendance_monthly_history route error boundary triggered', {
      digest: error?.digest,
      name: error?.name,
    });
    reportAdminError(error, {
      module: 'manager_attendance_monthly_history',
      digest: error?.digest,
    });
  }, [error]);

  return (
    <main className="min-h-screen bg-page p-6 flex items-center justify-center">
      <section className="max-w-md rounded-xl border border-border bg-card p-6 shadow-card text-center" role="alert">
        <h2 className="text-lg font-semibold text-text-primary">{tManagerErr('MODULE_ERROR')}</h2>
        <p className="mt-2 text-sm text-text-secondary">{tManagerErr('GENERIC_BODY')}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
        >
          {tManagerErr('RETRY')}
        </button>
      </section>
    </main>
  );
}
