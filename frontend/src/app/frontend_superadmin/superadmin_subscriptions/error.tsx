'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function SuperadminSubscriptionsRootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Superadmin Subscriptions domain error:', error);
  }, [error]);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-md rounded-xl border border-red-500/20 bg-red-50/10 dark:bg-red-950/10 p-6 backdrop-blur">
        <h2 className="text-xl font-bold text-red-600 dark:text-red-400">Subscriptions Domain Error</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          An error occurred in the Superadmin Subscriptions workspace.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={reset}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Try Again
          </button>
          <Link
            href="/superadmin/superadmin_subscriptions/subscriptions_overview"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            Return to Subscriptions
          </Link>
        </div>
      </div>
    </div>
  );
}
