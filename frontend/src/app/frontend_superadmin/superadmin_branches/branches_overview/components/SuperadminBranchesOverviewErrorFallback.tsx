'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface SuperadminBranchesOverviewErrorFallbackProps {
  error: Error & { digest?: string };
  onRetry: () => void;
}

export default function SuperadminBranchesOverviewErrorFallback({
  onRetry,
}: SuperadminBranchesOverviewErrorFallbackProps) {
  const t = useTranslations('SUPERADMIN_BRANCHES.OVERVIEW');
  return (
    <div
      role="alert"
      className="mx-auto my-12 max-w-lg rounded-2xl border border-border bg-danger-bg p-6 text-center backdrop-blur-md shadow-card"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg text-danger-text border border-border">
        <AlertTriangle size={24} aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-bold text-text-primary">{t('ERROR_FALLBACK_TITLE')}</h3>
      <p className="mt-1.5 text-xs text-danger-text">
        {t('ERROR_FALLBACK_MESSAGE')}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-4 py-2 text-xs font-semibold text-on-danger hover:bg-danger motion-safe:transition-colors cursor-pointer"
      >
        <RotateCcw size={14} aria-hidden="true" />
        <span>{t('TRY_AGAIN')}</span>
      </button>
    </div>
  );
}
