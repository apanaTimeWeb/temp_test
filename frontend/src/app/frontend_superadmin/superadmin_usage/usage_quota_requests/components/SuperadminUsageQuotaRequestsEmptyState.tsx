// components/SuperadminUsageQuotaRequestsEmptyState.tsx
// RESPONSIBILITY: Render empty state when no quota requests match the active filters.
'use client';

import React from 'react';
import { GitBranch, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface SuperadminUsageQuotaRequestsEmptyStateProps {
  onReset?: () => void;
}

export function SuperadminUsageQuotaRequestsEmptyState({
  onReset,
}: SuperadminUsageQuotaRequestsEmptyStateProps) {
  const t = useTranslations('SUPERADMIN_USAGE_QUOTA_REQUESTS');
  return (
    <div className="rounded-xl border border-border bg-card p-12 text-center space-y-3">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-warning-bg text-warning-text border border-warning-border">
        <GitBranch className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-bold text-text-primary">{t('empty_title')}</h3>
      <p className="mx-auto max-w-sm text-xs text-text-secondary leading-relaxed">
        {t('empty_desc')}
      </p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t('empty_reset')}
        </button>
      )}
    </div>
  );
}
