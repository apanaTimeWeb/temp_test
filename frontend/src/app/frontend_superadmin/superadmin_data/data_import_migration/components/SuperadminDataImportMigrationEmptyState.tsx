// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationEmptyState.tsx
'use client';

/**
 * @file SuperadminDataImportMigrationEmptyState.tsx
 * @description Clean empty state distinguishing zero migration batches from filtered-empty results.
 */

import React from 'react';
import { History, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface EmptyStateProps {
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function SuperadminDataImportMigrationEmptyState({ hasActiveFilters, onResetFilters }: EmptyStateProps) {
  const t = useTranslations('SUPERADMIN_DATA_IMPORT_MIGRATION');
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center bg-card">
      <div className="p-3.5 rounded-2xl bg-warning-bg text-warning-text mb-3">
        <History className="w-8 h-8" aria-hidden="true" />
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
          className="mt-4 inline-flex items-center gap-1.5 min-h-11 px-4 py-2 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          {t('empty_reset')}
        </button>
      )}
    </div>
  );
}
