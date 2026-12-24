// RESPONSIBILITY: Leaf-local accessible pagination controls for data_restore_operations.
// FLOW: SuperadminDataRestoreOperationsSnapshotsTable -> SuperadminDataRestoreOperationsPagination -> callbacks

'use client';

import { useId } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export interface SuperadminDataRestoreOperationsPaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  itemLabel?: string;
}

export default function SuperadminDataRestoreOperationsPagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  itemLabel,
}: SuperadminDataRestoreOperationsPaginationProps) {
  const t = useTranslations('SUPERADMIN_DATA_RESTORE_OPERATIONS');
  const rowsSelectId = useId();
  const resolvedLabel = itemLabel ?? t('pagination_items');
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(Math.max(0, totalItems) / safePageSize));
  const currentPage = Math.min(Math.max(0, page), totalPages - 1);
  const start = totalItems === 0 ? 0 : currentPage * safePageSize + 1;
  const end = totalItems === 0 ? 0 : Math.min((currentPage + 1) * safePageSize, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 text-xs text-text-secondary">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-live="polite" className="tabular-nums">
          {totalItems === 0
            ? t('pagination_zero', { label: resolvedLabel })
            : t('pagination_showing', { start, end, total: totalItems, label: resolvedLabel })}
        </span>
        {onPageSizeChange && (
          <label htmlFor={rowsSelectId} className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>{t('pagination_rows')}</span>
            <select
              id={rowsSelectId}
              name="rowsPerPage"
              aria-label={t('pagination_rows_aria')}
              value={safePageSize}
              onChange={(e) => onPageSizeChange(Number(e.currentTarget.value))}
              className="min-h-11 rounded-lg border border-border bg-input px-2 py-1 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(0, currentPage - 1))}
          disabled={currentPage <= 0}
          aria-label={t('pagination_prev')}
          className="inline-flex items-center gap-1 min-h-11 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-all motion-safe:active:scale-[0.98]"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>{t('pagination_prev')}</span>
        </button>
        <span className="px-2 font-mono text-xs text-text-primary tabular-nums">
          {currentPage + 1} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages - 1, currentPage + 1))}
          disabled={currentPage + 1 >= totalPages}
          aria-label={t('pagination_next')}
          className="inline-flex items-center gap-1 min-h-11 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-all motion-safe:active:scale-[0.98]"
        >
          <span>{t('pagination_next')}</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
