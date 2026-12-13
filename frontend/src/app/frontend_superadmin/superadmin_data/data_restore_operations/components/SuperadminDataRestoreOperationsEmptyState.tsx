// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/components/SuperadminDataRestoreOperationsEmptyState.tsx
'use client';

/**
 * @file SuperadminDataRestoreOperationsEmptyState.tsx
 * @description Clean empty state displayed when no backup snapshots match filters.
 */

import React from 'react';
import { Database, RefreshCw } from 'lucide-react';

interface EmptyStateProps {
  onResetFilters: () => void;
}

export function SuperadminDataRestoreOperationsEmptyState({ onResetFilters }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-card rounded-2xl border border-dashed border-border">
      <div className="p-3.5 rounded-2xl bg-info-bg text-info-text mb-3">
        <Database className="w-8 h-8" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">
        No Backup Snapshots Found
      </h3>
      <p className="text-xs text-text-secondary mt-1 max-w-sm">
        No snapshot records match your current filter parameters or search query.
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
