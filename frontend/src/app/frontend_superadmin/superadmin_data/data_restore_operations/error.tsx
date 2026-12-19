// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/error.tsx
'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function ErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS');
  return (
    <div
      className="flex flex-col items-center justify-center min-h-[400px] p-6 text-center bg-danger-bg rounded-2xl border border-border"
      role="alert"
    >
      <div className="p-3 rounded-full bg-danger-bg text-danger-text border border-border mb-4">
        <AlertTriangle className="w-8 h-8" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-text-primary">
        {t('route_error_title')}
      </h2>
      <p className="text-xs text-text-secondary mt-1 max-w-md">
        {t('route_error_desc')}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-on-primary bg-primary hover:bg-primary-hover rounded-lg shadow-sm motion-safe:transition-colors motion-safe:active:scale-[0.98] cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        {t('route_error_retry')}
      </button>
    </div>
  );
}
