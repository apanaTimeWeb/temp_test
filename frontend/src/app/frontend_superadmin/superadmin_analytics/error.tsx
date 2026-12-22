'use client';

import React from 'react';
import Link from 'next/link';
import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTES } from '@/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/config/superadmin_analytics_platform_reports.url_config';

export default function SuperadminAnalyticsRootError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-danger-border bg-card p-6 backdrop-blur">
        <h2 className="text-xl font-bold text-danger-text">Analytics Domain Error</h2>
        <p className="mt-2 text-sm text-text-secondary">
          An error occurred in the Superadmin Analytics workspace.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-colors hover:opacity-90 cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href={SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ROUTES.root}
            className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold text-text-primary motion-safe:transition-colors hover:bg-surface-hover"
          >
            Return to Analytics
          </Link>
        </div>
      </div>
    </div>
  );
}
