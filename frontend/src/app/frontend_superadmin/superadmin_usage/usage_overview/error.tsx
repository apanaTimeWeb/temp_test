'use client';
// RESPONSIBILITY: Standard error boundary for Superadmin Usage Overview sub-module.
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function SuperadminUsageOverviewError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center backdrop-blur-xl">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger-bg text-danger border border-danger/30 shadow-lg">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h2 className="mt-4 text-base font-bold text-primary">Usage Monitoring Telemetry Unavailable</h2>
      <p className="mt-1 max-w-md text-xs text-secondary leading-relaxed">
        {error.message || 'Failed to aggregate resource metrics across library nodes. Please retry connection.'}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary shadow-md hover:bg-primary-hover cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Retry Telemetry Sync
      </button>
    </div>
  );
}
