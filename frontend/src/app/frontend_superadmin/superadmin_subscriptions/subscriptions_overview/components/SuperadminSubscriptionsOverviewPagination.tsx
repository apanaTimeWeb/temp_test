// RESPONSIBILITY: Render localized, mobile-first server pagination controls owned by subscriptions_overview (Strict WET).
// FLOW: PageClient -> SuperadminSubscriptionsOverviewPagination -> page/pageSize callbacks -> query params.
'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export interface SuperadminSubscriptionsOverviewPaginationProps {
  /** 0-indexed current page index. */
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange?: (newPageSize: number) => void;
  pageSizeOptions?: readonly number[];
}

/**
 * Displays range summary, page-size selector (aligned with backend max limit 100), and Previous/Next controls.
 */
export default function SuperadminSubscriptionsOverviewPagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
}: SuperadminSubscriptionsOverviewPaginationProps) {
  const t = useTranslations('SUPERADMIN_SUBSCRIPTIONS');
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const effectivePage = Math.min(Math.max(0, page), totalPages - 1);
  const startItem = totalItems === 0 ? 0 : effectivePage * safePageSize + 1;
  const endItem = Math.min((effectivePage + 1) * safePageSize, totalItems);

  return (
    <nav
      aria-label={t('COPY.TABLE_PAGINATION')}
      className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-surface text-xs text-text-secondary"
      data-testid="superadmin-subscriptions-overview-pagination"
    >
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
        <span>
          {totalItems === 0
            ? t('COPY.TABLE_ROWS_ZERO')
            : t('COPY.TABLE_ROWS_RANGE', { start: startItem, end: endItem, total: totalItems })}
        </span>
        {onPageSizeChange && (
          <label className="flex items-center gap-1.5">
            <span className="text-xs text-text-secondary">{t('COPY.PAGINATION_ROWS_LABEL')}</span>
            <select id="sup-subscriptions-overview-pagination-safe-page-size" name="sup-subscriptions-overview-pagination-safe-page-size"
              aria-label={t('COPY.PAGINATION_ROWS_ARIA')}
              value={safePageSize}
              onChange={(event) => {
                onPageSizeChange(Number(event.target.value));
                onPageChange(0);
              }}
              className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              data-testid="superadmin-subscriptions-overview-page-size"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-1 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          disabled={effectivePage <= 0}
          onClick={() => onPageChange(Math.max(0, effectivePage - 1))}
          data-testid="superadmin-subscriptions-overview-page-prev"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>{t('COPY.TABLE_PREVIOUS')}</span>
        </button>

        <span className="text-xs text-text-secondary px-1 font-mono" aria-live="polite">
          {t('COPY.PAGINATION_PAGE_INDICATOR', { current: effectivePage + 1, total: totalPages })}
        </span>

        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-1 px-3.5 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          disabled={effectivePage >= totalPages - 1}
          onClick={() => onPageChange(Math.min(totalPages - 1, effectivePage + 1))}
          data-testid="superadmin-subscriptions-overview-page-next"
        >
          <span>{t('COPY.TABLE_NEXT')}</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
