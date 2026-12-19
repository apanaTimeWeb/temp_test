'use client';

// RESPONSIBILITY: Renders the Next.js native error boundary for the manager_trust_scores module.
// DATA FLOW: Next.js Router -> error.tsx

import { logger } from '@/lib/logger';
import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const tErrors = useTranslations('manager.manager_trust_scores.errors');
  useEffect(() => {
    logger.error('Trust scores route error boundary caught error', { digest: error.digest });
  }, [error]);

  return (
    <div className="flex h-full min-h-64 flex-col items-center justify-center gap-4 p-8 text-center" role="alert">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger-text">
        <AlertTriangle size={20} strokeWidth={2} aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold text-text-primary">{tErrors('MODULE_ERROR_TITLE')}</h2>
        <p className="text-sm text-text-secondary">{tErrors('MODULE_ERROR')}</p>
      </div>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-on-primary motion-safe:transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {tErrors('RETRY')}
      </button>
    </div>
  );
}
