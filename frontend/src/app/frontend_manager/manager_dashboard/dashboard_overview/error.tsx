'use client';
// RESPONSIBILITY: Next.js route error boundary for manager dashboard overview with structured logging and retry.

import { logger } from '@/lib/logger';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ManagerDashboardOverviewError({
  error,
  reset,
}: {
  error?: Error & { digest?: string };
  reset: () => void;
}) {
  const tManagerUi = useTranslations('manager.manager_dashboard.errors');
  useEffect(() => {
    if (error) {
      logger.error('dashboard_overview.route_error', {
        name: error.name,
        digest: error.digest,
      });
    }
  }, [error]);

  return (
    <main className="min-h-screen bg-surface p-6 flex items-center justify-center">
      <section className="max-w-md rounded-xl border border-border bg-card p-6 shadow-card text-center" role="alert">
        <h2 className="text-section-title font-semibold text-danger-text">{tManagerUi('MODULE_ERROR')}</h2>
        <p className="mt-2 text-body text-text-secondary">{tManagerUi('GENERIC_BODY')}</p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex min-h-11 min-w-28 items-center justify-center rounded-md bg-primary px-4 py-2 text-body font-medium text-on-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
        >
          {tManagerUi('RETRY')}
        </button>
      </section>
    </main>
  );
}
