'use client';
// RESPONSIBILITY: Next.js route error boundary for manager notification center with structured logging and retry.

import { logger } from '@/lib/logger';
import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ManagerCommunicationNotificationCenterError({
  error,
  reset,
}: {
  error?: Error & { digest?: string };
  reset: () => void;
}) {
  const tErrors = useTranslations('manager.manager_notification_center.errors');
  useEffect(() => {
    if (error) {
      logger.error('notification_center.route_error', {
        name: error.name,
        digest: error.digest,
      });
    }
  }, [error]);

  return (
    <main className="flex min-h-64 h-full items-center justify-center bg-surface p-8" role="alert">
      <section className="max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-card space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger-text">
          <AlertTriangle size={20} strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-text-primary">{tErrors('MODULE_ERROR')}</h2>
          <p className="text-sm text-text-secondary">{tErrors('GENERIC_BODY')}</p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-on-primary motion-safe:transition-colors hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
        >
          {tErrors('RETRY')}
        </button>
      </section>
    </main>
  );
}
