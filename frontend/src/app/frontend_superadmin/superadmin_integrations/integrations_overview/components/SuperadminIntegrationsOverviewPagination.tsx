'use client';
// RESPONSIBILITY: Leaf-local accessible pagination control for integration logs (no cross-module import).

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  itemLabel?: string;
}

const PAGE_SIZES = [10, 25, 50, 100];

export const SuperadminIntegrationsOverviewPagination: React.FC<Props> = ({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  itemLabel = 'items',
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : page * pageSize + 1;
  const end = Math.min(totalItems, (page + 1) * pageSize);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 text-xs text-text-secondary">
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Showing <strong className="text-text-primary">{start}–{end}</strong> of{' '}
          <strong className="text-text-primary">{totalItems}</strong> {itemLabel}
        </span>
        <label className="inline-flex items-center gap-1.5">
          <span>Rows:</span>
          <select id="sup-integrations-overview-pagination-page-size" name="sup-integrations-overview-pagination-page-size"
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(0);
            }}
            className="rounded-lg border border-border bg-input px-2 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(0, page - 1))}
          disabled={page <= 0}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>Prev</span>
        </button>
        <span className="font-mono text-text-primary">
          {page + 1} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
          disabled={page >= totalPages - 1}
          aria-label="Next page"
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
