'use client';
// RESPONSIBILITY: Display placeholder when security audit logs or events have 0 matches.

import React from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  onReset?: () => void;
}

export function SuperadminAnalyticsSecurityReportsEmptyState({ onReset }: Props) {
  const t = useTranslations('SUPERADMIN_ANALYTICS_SECURITY_REPORTS');
  return (
    <div
      className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-3 shadow-card"
      data-testid="security-reports-empty-state"
    >
      <div className="w-14 h-14 mx-auto rounded-2xl bg-success-bg text-success-text flex items-center justify-center border border-border shadow-card">
        <ShieldCheck size={26} aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-text-primary tracking-tight">{t('EMPTY_TITLE')}</h3>
      <p className="text-xs text-text-secondary max-w-sm mx-auto">
        {t('EMPTY_BODY')}
      </p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-all cursor-pointer shadow-card motion-safe:active:scale-95"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>{t('EMPTY_RESET')}</span>
        </button>
      )}
    </div>
  );
}
