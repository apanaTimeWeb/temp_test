'use client';

// RESPONSIBILITY: Leaf-local accessible pagination footer for billing_transactions ledger (Strict WET).
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface SuperadminBillingTransactionsPaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange: (nextSize: number) => void;
  showingLabel: string;
  perPageLabel: string;
  prevLabel: string;
  nextLabel: string;
}

const PAGE_SIZES = [10, 20, 50] as const;

export function SuperadminBillingTransactionsPagination({
  page, pageSize, totalItems, onPageChange, onPageSizeChange,
  showingLabel, perPageLabel, prevLabel, nextLabel,
}: SuperadminBillingTransactionsPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  const safePage = Math.min(page, totalPages - 1);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-border bg-surface-zebra text-xs text-text-secondary">
      <div className="flex flex-wrap items-center gap-3">
        <span>{showingLabel}</span>
        <label className="inline-flex items-center gap-1.5">
          <span>{perPageLabel}</span>
          <select
            id="billing-transactions-page-size"
            name="billingTransactionsPageSize"
            value={pageSize}
            onChange={(e) => { onPageSizeChange(Number(e.target.value)); onPageChange(0); }}
            className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-text-primary focus:outline-none focus:ring-2 focus:ring-focus-ring cursor-pointer"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size} className="bg-popover text-text-primary">{size}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={safePage <= 0}
          onClick={() => onPageChange(Math.max(0, safePage - 1))}
          className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed font-semibold cursor-pointer motion-safe:transition-colors"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>{prevLabel}</span>
        </button>
        <span className="px-2 font-mono text-text-primary">{safePage + 1} / {totalPages}</span>
        <button
          type="button"
          disabled={safePage + 1 >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages - 1, safePage + 1))}
          className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-input text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed font-semibold cursor-pointer motion-safe:transition-colors"
        >
          <span>{nextLabel}</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
