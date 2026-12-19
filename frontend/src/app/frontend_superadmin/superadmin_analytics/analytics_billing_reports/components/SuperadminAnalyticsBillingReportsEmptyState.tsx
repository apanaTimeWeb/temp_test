'use client';
// RESPONSIBILITY: Display empty state presentation when no billing reports records are found.

import React from 'react';
import { Receipt, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  onReset?: () => void;
  message?: string;
}

export function SuperadminAnalyticsBillingReportsEmptyState({ onReset, message }: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_BILLING_REPORTS');
  return (
    <div
      className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border border-dashed border-border bg-card shadow-card"
      role="status"
      aria-label={t('EMPTY_ARIA')}
    >
      <div className="w-14 h-14 rounded-2xl bg-primary-subtle border border-border text-primary-text flex items-center justify-center mb-4 shadow-card">
        <Receipt size={26} aria-hidden="true" />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-text-primary tracking-tight">
        {t('EMPTY_TITLE')}
      </h3>
      <p className="mt-1 text-xs sm:text-sm text-text-secondary max-w-md">
        {message ?? t('EMPTY_BODY')}
      </p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>{t('EMPTY_RESET')}</span>
        </button>
      )}
    </div>
  );
}
