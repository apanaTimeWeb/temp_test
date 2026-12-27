'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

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
  const tManagerUi = useTranslations('manager.manager_alumni.ui');
  const rowsPerPageId = useId();
  if (totalRows <= 0) return null;

  return (
    <div className="border-t border-border px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
      <span className="text-center sm:text-left">
        {tManagerUi('pagination_showing', { start: startItem, end: endItem, total: totalRows })}
      </span>
      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 sm:gap-4 w-full sm:w-auto">
        <div className="flex items-center gap-1.5">
          <label htmlFor={rowsPerPageId} className="text-xs text-text-secondary whitespace-nowrap">
            {tManagerUi('rows_per_page_label')}
          </label>
          <select name="select_1_1"
            id={rowsPerPageId}
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="min-h-11 rounded-lg border border-border bg-input px-2 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
            className="mgr-btn mgr-btn-secondary min-h-11 px-3 text-xs disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <ChevronLeft size={15} className="shrink-0 text-primary-text" aria-hidden="true" />
            <span>{tManagerUi('previous_label')}</span>
          </button>
          <span className="text-xs whitespace-nowrap px-1" aria-current="page">
            {tManagerUi('pagination_page_of', { current: effectivePage + 1, total: pageCount })}
          </span>
          <button
            type="button"
            data-testid="manager-alumni-pagination-next"
            disabled={effectivePage >= pageCount - 1}
            onClick={() => onPageChange(effectivePage + 1)}
            className="mgr-btn mgr-btn-secondary min-h-11 px-3 text-xs disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <span>{tManagerUi('next_label')}</span>
            <ChevronRight size={15} className="shrink-0 text-primary-text" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
