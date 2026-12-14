// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/components/SuperadminDataArchiveRetentionEmptyState.tsx
'use client';

/**
 * @file SuperadminDataArchiveRetentionEmptyState.tsx
 * @description Clean empty state displayed when no archived records match filters.
 */

import React from 'react';
import { Archive, RefreshCw } from 'lucide-react';

interface EmptyStateProps {
  onResetFilters: () => void;
}

export function SuperadminDataArchiveRetentionEmptyState({ onResetFilters }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center bg-card rounded-2xl border border-dashed border-border">
      <div className="p-3.5 rounded-2xl bg-info-bg text-info-text mb-3">
        <Archive className="w-8 h-8" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">
        No Archived Records Found
      </h3>
      <p className="text-xs text-text-secondary mt-1 max-w-sm">
        No archived cold-storage records match your selected entity or tier filter.
      </p>
      <button
        type="button"
        onClick={onResetFilters}
        className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-text-primary bg-surface hover:bg-surface-hover border border-border rounded-lg motion-safe:transition-colors cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Reset Filter Criteria
      </button>
    </div>
  );
}
