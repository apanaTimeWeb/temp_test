'use client';
// RESPONSIBILITY: Renders pagination controls for the admin members directory table.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface AdminMembersDirectoryTablePaginationProps {
  currentPage: number;
  pageSize: number;
  pageCount: number;
  totalCount: number;
  onPageSizeChange: (size: number) => void;
  onPageChange: (updater: (current: number) => number) => void;
}

export function AdminMembersDirectoryTablePagination({
  currentPage,
  pageSize,
  pageCount,
  totalCount,
  onPageSizeChange,
  onPageChange,
}: AdminMembersDirectoryTablePaginationProps) {
  const t = useTranslations('ADMIN_MEMBERS');

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-text-secondary bg-surface-highlight">
      <span>
        {t('PAGINATION_SHOWING_RANGE', {
          start: currentPage * pageSize + 1,
          end: Math.min((currentPage + 1) * pageSize, totalCount),
          total: totalCount,
        })}
      </span>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <label htmlFor="rows-per-page-members-directory" className="text-xs text-text-secondary whitespace-nowrap">
            Rows per page:
          </label>
          <select
            id="rows-per-page-members-directory"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex items-center min-h-11 rounded-lg border border-border bg-card px-3 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors"
            disabled={currentPage === 0}
            onClick={() => onPageChange((current) => Math.max(0, current - 1))}
          >
            <ChevronLeft size={14} className="me-1 text-text-secondary" aria-hidden="true" /> {t('PAGINATION_PREVIOUS')}
          </button>
          <span className="text-xs text-text-secondary">
            Page {currentPage + 1} of {pageCount}
          </span>
          <button
            type="button"
            className="inline-flex items-center min-h-11 rounded-lg border border-border bg-card px-3 py-1 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors"
            disabled={currentPage >= pageCount - 1}
            onClick={() => onPageChange((current) => Math.min(pageCount - 1, current + 1))}
          >
            {t('PAGINATION_NEXT')} <ChevronRight size={14} className="ms-1 text-text-secondary" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
