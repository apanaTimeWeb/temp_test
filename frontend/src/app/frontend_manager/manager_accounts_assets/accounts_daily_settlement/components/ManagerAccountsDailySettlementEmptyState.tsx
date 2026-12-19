'use client';
// RESPONSIBILITY: Renders accessible empty or filtered-empty state for the daily settlement table.

import { ClipboardList, RotateCcw } from 'lucide-react';

interface ManagerAccountsDailySettlementEmptyStateProps {
  title: string;
  subtitle: string;
  resetLabel?: string;
  onReset?: () => void;
}

export function ManagerAccountsDailySettlementEmptyState({
  title,
  subtitle,
  resetLabel,
  onReset,
}: ManagerAccountsDailySettlementEmptyStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="manager_accounts_daily_settlement-empty-state"
      className="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-surface-highlight text-text-secondary">
        <ClipboardList size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-md">
        <p className="text-sm font-semibold text-text-primary">{title}</p>
        <p className="text-xs text-text-secondary">{subtitle}</p>
      </div>
      {onReset && resetLabel ? (
        <button
          type="button"
          onClick={onReset}
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
        >
          <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{resetLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
