'use client';
// RESPONSIBILITY: Renders the Next.js native error boundary for the manager_collect_fee module.
// DATA FLOW: Next.js Router -> error.tsx

import { logger } from '@/lib/logger';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const tManagerUi = useTranslations('manager.manager_collect_fee.errors');
  useEffect(() => {
    logger.error('ManagerFinanceCollectFee route error', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-64 p-8 text-center space-y-4" role="alert">
      <h2 className="text-xl font-semibold text-danger-text">{tManagerUi('MODULE_ERROR')}</h2>
      <button
        type="button"
        onClick={() => reset()}
        className="min-h-11 px-5 py-2.5 bg-primary text-on-primary rounded-md font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        {tManagerUi('RETRY')}
      </button>
    </div>
  );
}
