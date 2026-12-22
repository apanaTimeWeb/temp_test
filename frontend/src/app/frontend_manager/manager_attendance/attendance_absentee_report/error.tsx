'use client';
// RESPONSIBILITY: Route-level error boundary with logger + errorMonitoring and safe localized retry UI.

import { reportAdminError } from '@/lib/errorMonitoring';
import { logger } from '@/lib/logger';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ManagerAttendanceAbsenteeReportError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tErrors = useTranslations('manager.manager_absentee_report.errors');

  useEffect(() => {
    logger.error('attendance_absentee_report route boundary error', { digest: error.digest });
    reportAdminError(error, { module: 'manager_absentee_report', digest: error.digest });
  }, [error]);

  return (
    <main className="min-h-64 bg-page p-6 flex items-center justify-center">
      <section
        className="max-w-md rounded-xl border border-border bg-card p-6 shadow-card text-center space-y-4"
        role="alert"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-bg text-danger-text border border-danger">
          <AlertTriangle size={20} strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-text-primary">{tErrors('MODULE_ERROR')}</h2>
          <p className="text-sm text-text-secondary">{tErrors('GENERIC_BODY')}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
        >
          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
          <span>{tErrors('RETRY')}</span>
        </button>
      </section>
    </main>
  );
}
