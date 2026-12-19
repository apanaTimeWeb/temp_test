// components/SuperadminDataOverviewEmptyState.tsx
// RESPONSIBILITY: Renders friendly empty state when no Disaster Recovery data is available. No API calls.
'use client';

import React from 'react';
import { Database, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SuperadminDataOverviewEmptyStateProps {
  onTriggerBackup: () => void;
}

export function SuperadminDataOverviewEmptyState({ onTriggerBackup }: SuperadminDataOverviewEmptyStateProps) {
  const t = useTranslations('SUPERADMIN_DATA_OVERVIEW_COPY');
  return (
    <div
      className="p-12 text-center rounded-xl border border-dashed border-border bg-card flex flex-col items-center justify-center space-y-4"
      data-testid="data_overview-empty-state"
    >
      <div className="p-4 rounded-full bg-purple-bg text-purple-text">
        <Database size={32} aria-hidden="true" />
      </div>
      <div>
        <h3 className="text-base font-bold text-text-primary">{t('EMPTY_TITLE')}</h3>
        <p className="text-xs text-text-secondary mt-1 max-w-md">
          {t('EMPTY_BODY')}
        </p>
      </div>
      <button
        type="button"
        onClick={onTriggerBackup}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <Plus size={14} aria-hidden="true" />
        <span>{t('EMPTY_CTA')}</span>
      </button>
    </div>
  );
}
