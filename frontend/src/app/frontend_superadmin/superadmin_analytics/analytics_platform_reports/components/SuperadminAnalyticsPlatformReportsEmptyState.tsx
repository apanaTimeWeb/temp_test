'use client';
// RESPONSIBILITY: Display empty state presentation when no platform reports records are found.

import React from 'react';
import { Building2, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  onReset?: () => void;
  message?: string;
}

export function SuperadminAnalyticsPlatformReportsEmptyState({ onReset, message }: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_PLATFORM_REPORTS');
  return (
    <div
      className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border border-dashed border-border bg-card shadow-card"
      role="status"
      aria-label={t('EMPTY_ARIA')}
    >
      <div className="w-14 h-14 rounded-full bg-info-bg text-info-text flex items-center justify-center mb-4">
        <Building2 size={26} aria-hidden="true" />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-text-primary">
        {t('EMPTY_TITLE')}
      </h3>
      <p className="mt-1 text-xs sm:text-sm text-text-secondary max-w-md">
        {message ?? t('EMPTY_BODY')}
      </p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>{t('EMPTY_RESET')}</span>
        </button>
      )}
    </div>
  );
}
