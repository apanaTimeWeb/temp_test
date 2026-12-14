'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ManagerMembersAlumniPaginationBarProps {
  startItem: number;
  endItem: number;
  totalRows: number;
  pageSize: number;
  effectivePage: number;
  pageCount: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newPageSize: number) => void;
}

export function ManagerMembersAlumniPaginationBar({
  startItem,
  endItem,
  totalRows,
  pageSize,
  effectivePage,
  pageCount,
  onPageChange,
  onPageSizeChange,
}: ManagerMembersAlumniPaginationBarProps) {
  if (totalRows <= 0) return null;

  return (
    <div className="border-t border-border px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
      <span className="text-center sm:text-left">
        Showing <strong className="text-primary font-semibold">{startItem}–{endItem}</strong> of <strong className="text-primary font-semibold">{totalRows}</strong> alumni records
      </span>
      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-4 w-full sm:w-auto">
        <div className="flex items-center gap-1.5">
          <label htmlFor="alumni-rows-per-page" className="text-xs text-text-secondary whitespace-nowrap">
            Rows per page:
          </label>
          <select
            id="alumni-rows-per-page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded-lg border border-border bg-input px-2 h-8 text-xs text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="manager-alumni-pagination-prev"
            disabled={effectivePage === 0}
            onClick={() => onPageChange(effectivePage - 1)}
            className="mgr-btn mgr-btn-secondary h-8 px-3 text-xs disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <ChevronLeft size={15} className="shrink-0 text-primary" />
            <span>Previous</span>
          </button>
          <span className="text-xs whitespace-nowrap px-1">
            Page <strong className="text-primary">{effectivePage + 1}</strong> of <strong className="text-primary">{pageCount}</strong>
          </span>
          <button
            type="button"
            data-testid="manager-alumni-pagination-next"
            disabled={effectivePage >= pageCount - 1}
            onClick={() => onPageChange(effectivePage + 1)}
            className="mgr-btn mgr-btn-secondary h-8 px-3 text-xs disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <span>Next</span>
            <ChevronRight size={15} className="shrink-0 text-primary" />
          </button>
        </div>
      </div>
    </div>
  );
}
