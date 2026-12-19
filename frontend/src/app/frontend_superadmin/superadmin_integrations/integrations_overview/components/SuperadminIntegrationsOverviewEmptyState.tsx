// components/SuperadminIntegrationsOverviewEmptyState.tsx
// RESPONSIBILITY: Render empty state UI when no integration records match active filters.
// DATA FLOW: Props -> SuperadminIntegrationsOverviewEmptyState -> JSX.
'use client';

import { Cable, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';

interface SuperadminIntegrationsOverviewEmptyStateProps {
  title?: string;
  subtitle?: string;
  onResetFilters?: () => void;
}

export const SuperadminIntegrationsOverviewEmptyState: React.FC<SuperadminIntegrationsOverviewEmptyStateProps> = ({
  title,
  subtitle,
  onResetFilters,
}) => {
  const t = useTranslations('SUPERADMIN_INTEGRATIONS');
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-card"
      data-testid="superadmin-integrations-empty-state"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-bg text-purple-text border border-border mb-4">
        <Cable size={26} strokeWidth={2} aria-hidden="true" />
      </div>
      <h3 className="text-base font-bold text-text-primary tracking-tight">{title ?? t('EMPTY_TITLE')}</h3>
      <p className="mt-1.5 max-w-sm text-xs text-text-secondary leading-relaxed">{subtitle ?? t('COPY.EMPTY_DEFAULT_SUBTITLE')}</p>
      {onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover px-4 py-2 text-xs font-semibold text-on-primary cursor-pointer motion-safe:transition-colors min-w-32 justify-center shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>{t('RESET_FILTERS')}</span>
        </button>
      )}
    </div>
  );
};
