// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/components/SuperadminDataImportMigrationEmptyState.tsx
'use client';

/**
 * @file SuperadminDataImportMigrationEmptyState.tsx
 * @description Clean empty state displayed when no migration batch history exists.
 */

import React from 'react';
import { History, RefreshCw } from 'lucide-react';

interface EmptyStateProps {
  onResetFilters: () => void;
}

export function SuperadminDataImportMigrationEmptyState({ onResetFilters }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-card rounded-2xl border border-dashed border-border">
      <div className="p-3.5 rounded-2xl bg-warning-bg text-warning-text mb-3">
        <History className="w-8 h-8" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">
        No Migration Batches Found
      </h3>
      <p className="text-xs text-text-secondary mt-1 max-w-sm">
        No previous library import batches match the selected filter criteria.
      </p>
      <button
        type="button"
        onClick={onResetFilters}
        className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Reset Filter Criteria
      </button>
    </div>
  );
}
