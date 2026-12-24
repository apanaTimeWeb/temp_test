// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionEmptyState.tsx
'use client';

/** @file SuperadminDataArchiveRetentionEmptyState.tsx - Distinguishes zero archive records from filtered-empty results. */

import React from 'react';
import { Archive, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface EmptyStateProps {
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function SuperadminDataArchiveRetentionEmptyState({ hasActiveFilters, onResetFilters }: EmptyStateProps) {
  const t = useTranslations('SUPERADMIN_DATA_ARCHIVE_RETENTION');
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center bg-card">
      <div className="p-3.5 rounded-2xl bg-info-bg text-info-text mb-3">
        <Archive className="w-8 h-8" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">
        {hasActiveFilters ? t('empty_filtered_title') : t('empty_title')}
      </h3>
      <p className="text-xs text-text-secondary mt-1 max-w-sm">
        {hasActiveFilters ? t('empty_filtered_desc') : t('empty_desc')}
      </p>
      {hasActiveFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 min-h-11 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          {t('empty_reset')}
        </button>
      )}
    </div>
  );
}
