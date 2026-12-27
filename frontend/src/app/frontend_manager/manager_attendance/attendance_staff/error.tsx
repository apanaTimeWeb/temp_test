'use client';
// RESPONSIBILITY: Route-level error boundary for attendance_staff with logger + errorMonitoring and localized retry.

import { reportAdminError } from '@/lib/errorMonitoring';
import { logger } from '@/lib/logger';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ManagerAttendanceStaffError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('manager.manager_attendance_staff');

  useEffect(() => {
    logger.error('attendance_staff route boundary error', { digest: error.digest });
    reportAdminError(error, { module: 'manager_attendance_staff', digest: error.digest });
  }, [error]);

  return (
    <main className="min-h-64 bg-page p-6 flex items-center justify-center">
      <section className="max-w-md rounded-xl border border-border bg-card p-6 text-center space-y-4" role="alert">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-danger bg-danger-bg text-danger-text">
          <AlertTriangle size={20} strokeWidth={2} aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-text-primary">{t('errors.boundary_title')}</h2>
        <p className="text-sm text-text-secondary">{t('errors.boundary_body')}</p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
          <span>{t('actions.retry')}</span>
        </button>
      </section>
    </main>
  );
}
