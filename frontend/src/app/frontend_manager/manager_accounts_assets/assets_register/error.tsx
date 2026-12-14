'use client';
// RESPONSIBILITY: Renders the Next.js native error boundary for the assets_register module.
// DATA FLOW: Next.js Router -> error.tsx

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tManagerUi = useTranslations('manager.manager_assets.errors');
  void error;

  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center p-8 text-center space-y-4"
      role="alert"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-bg text-danger-text border border-danger">
        <AlertTriangle size={18} strokeWidth={2} />
      </div>
      <div className="space-y-1 max-w-md">
        <h2 className="text-lg font-semibold text-text-primary">{tManagerUi('GENERIC_TITLE')}</h2>
        <p className="text-sm text-text-secondary">{tManagerUi('GENERIC_BODY')}</p>
      </div>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:opacity-95 motion-safe:transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <RotateCcw size={18} strokeWidth={2} />
        {tManagerUi('RETRY')}
      </button>
    </div>
  );
}
