'use client';

// RESPONSIBILITY: Renders the Next.js native error boundary for the manager_subscriptions module.
// DATA FLOW: Next.js Router -> error.tsx

import { logger } from '@/lib/logger';
import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const tErrors = useTranslations('manager.manager_subscriptions.errors');
  useEffect(() => {
    logger.error('manager_subscriptions.error_boundary', error);
  }, [error]);
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-64 p-8 text-center space-y-4" role="alert">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger-text">
        <AlertTriangle size={20} strokeWidth={2} aria-hidden="true" />
      </div>
      <h2 className="text-xl font-semibold text-danger-text">{tErrors('MODULE_ERROR')}</h2>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-on-primary motion-safe:transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      >
        {tErrors('RETRY')}
      </button>
    </div>
  );
}
