'use client';

// RESPONSIBILITY: Leaf-local accessible pagination controls for users_directory (Strict WET).
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface SuperadminUsersDirectoryPaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPageIndex: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  itemLabel?: string;
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export default function SuperadminUsersDirectoryPagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  itemLabel = 'users',
}: SuperadminUsersDirectoryPaginationProps) {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  const start = totalItems === 0 ? 0 : safePage * safeSize + 1;
  const end = Math.min(totalItems, (safePage + 1) * safeSize);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-text-secondary">
      <div className="flex items-center gap-3 flex-wrap">
        <span>
          Showing <strong className="text-text-primary">{start}</strong>–<strong className="text-text-primary">{end}</strong> of{' '}
          <strong className="text-text-primary">{totalItems}</strong> {itemLabel}
        </span>
        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows:</span>
            <select id="sup-users-directory-pagination-safe-size" name="sup-users-directory-pagination-safe-size"
              aria-label="Rows per page"
              value={safeSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-lg border border-border bg-input px-2 py-1 text-xs text-text-primary focus:border-border-focus focus:outline-none"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(0, safePage - 1))}
          disabled={safePage <= 0}
          aria-label="Previous page"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-surface px-2.5 text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft size={14} aria-hidden="true" />
        </button>
        <span className="px-2 font-medium text-text-primary">
          Page {safePage + 1} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages - 1, safePage + 1))}
          disabled={safePage >= totalPages - 1}
          aria-label="Next page"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-surface px-2.5 text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
