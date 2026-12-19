'use client';

// RESPONSIBILITY: Dedicated empty and filtered-empty state component for billing_transactions ledger.
import { CreditCard } from 'lucide-react';

interface SuperadminBillingTransactionsEmptyStateProps {
  title: string;
  description: string;
  resetLabel?: string;
  onReset?: () => void;
}

export default function SuperadminBillingTransactionsEmptyState({
  title, description, resetLabel, onReset,
}: SuperadminBillingTransactionsEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-6 px-4 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-primary-subtle text-primary-text">
        <CreditCard size={18} aria-hidden="true" />
      </div>
      <p className="text-sm font-semibold text-text-primary">{title}</p>
      <p className="text-xs text-text-secondary max-w-md">{description}</p>
      {onReset && resetLabel && (
        <button
          type="button"
          onClick={onReset}
          className="mt-1 px-3 py-1.5 rounded-xl border border-border bg-input text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer"
        >
          {resetLabel}
        </button>
      )}
    </div>
  );
}
