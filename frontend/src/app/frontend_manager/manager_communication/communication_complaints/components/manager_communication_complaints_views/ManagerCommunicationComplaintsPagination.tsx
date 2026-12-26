'use client';
// RESPONSIBILITY: Render localized pagination controls for complaints table and mobile cards.

import { MANAGER_COMPLAINT_PAGE_SIZES } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import { useTranslations } from 'next-intl';

export interface ManagerCommunicationComplaintsPaginationProps {
  totalRows: number;
  startItem: number;
  endItem: number;
  pageSize: number;
  setPageSize: (size: number) => void;
  effectivePage: number;
  pageCount: number;
  setPage: (updater: number | ((prev: number) => number)) => void;
}

export function ManagerCommunicationComplaintsPagination({
  totalRows,
  startItem,
  endItem,
  pageSize,
  setPageSize,
  effectivePage,
  pageCount,
  setPage,
}: ManagerCommunicationComplaintsPaginationProps) {
  const tUi = useTranslations('manager.manager_complaints.ui');

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border text-xs text-text-secondary">
      <div>
        {tUi('pagination_showing', {
          start: totalRows === 0 ? 0 : startItem,
          end: endItem,
          total: totalRows,
        })}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <label htmlFor="complaints-rows-per-page">{tUi('rows_per_page')}</label>
        <select
          id="complaints-rows-per-page"
          name="rowsPerPage"
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value));
            setPage(0);
          }}
          className="min-h-11 rounded-lg border border-border bg-surface text-xs text-text-primary px-2.5 outline-none focus:border-border-focus"
        >
          {MANAGER_COMPLAINT_PAGE_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-1 ml-1">
          <button
            type="button"
            disabled={effectivePage <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="min-h-11 px-3 py-1 rounded-lg border border-border disabled:opacity-40 hover:bg-surface-hover cursor-pointer"
          >
            {tUi('previous_page')}
          </button>
          <span className="px-2 font-mono">
            {effectivePage + 1} / {Math.max(1, pageCount)}
          </span>
          <button
            type="button"
            disabled={effectivePage + 1 >= pageCount}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            className="min-h-11 px-3 py-1 rounded-lg border border-border disabled:opacity-40 hover:bg-surface-hover cursor-pointer"
          >
            {tUi('next_page')}
          </button>
        </div>
      </div>
    </div>
  );
}
