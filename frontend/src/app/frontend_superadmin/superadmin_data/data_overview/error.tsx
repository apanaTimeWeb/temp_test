// data_overview/error.tsx
'use client';

import React, { useEffect } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { logger } from '@/lib/logger';

export default function SuperadminDataOverviewError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logger.error('DataOverviewRouteError', error);
  }, [error]);

  return (
    <div
      className="p-8 rounded-xl border border-border bg-danger-bg text-center space-y-4 max-w-lg mx-auto my-12"
      data-testid="data_overview-route-error"
      role="alert"
    >
      <div className="p-3 rounded-full bg-danger-bg text-danger border border-border w-fit mx-auto">
        <AlertCircle size={28} />
      </div>
      <div>
        <h2 className="text-base font-bold text-primary">Disaster Recovery Cockpit Error</h2>
        <p className="text-xs text-secondary mt-1">
          Unable to establish communication with the disaster recovery cluster.
        </p>
      </div>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors cursor-pointer"
      >
        <RefreshCw size={13} />
        <span>Retry Connection</span>
      </button>
    </div>
  );
}
