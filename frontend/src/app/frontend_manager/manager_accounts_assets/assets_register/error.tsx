'use client';
// RESPONSIBILITY: Renders the Next.js native error boundary for the assets_register module.
// DATA FLOW: Next.js Router -> error.tsx -> logger + errorMonitoring -> localized retry UI.

import { reportAdminError } from '@/lib/errorMonitoring';
import { logger } from '@/lib/logger';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tErrors = useTranslations('manager.manager_assets_register.errors');

  useEffect(() => {
    logger.error('assets_register route boundary error', { digest: error.digest });
    reportAdminError(error, { module: 'manager_assets_register', digest: error.digest });
  }, [error]);

  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center p-8 text-center space-y-4"
      role="alert"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-bg text-danger-text border border-danger">
        <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-md">
        <h2 className="text-lg font-semibold text-text-primary">{tErrors('GENERIC_TITLE')}</h2>
        <p className="text-sm text-text-secondary">{tErrors('GENERIC_BODY')}</p>
      </div>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:opacity-95 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
        {tErrors('RETRY')}
      </button>
    </div>
  );
}
