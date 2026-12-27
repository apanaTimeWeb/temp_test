'use client';
// RESPONSIBILITY: Localized pagination footer for the asset maintenance table.
import { useTranslations } from 'next-intl';

interface Props {
  totalRows: number;
  startItem: number;
  endItem: number;
  effectivePage: number;
  pageCount: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newPageSize: number) => void;
}

export function ManagerAssetsMaintenanceTablePagination({
  totalRows, startItem, endItem, effectivePage, pageCount, pageSize, onPageChange, onPageSizeChange,
}: Props) {
  const tUi = useTranslations('manager.manager_assets_maintenance.ui');
  if (totalRows <= 0) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-text-secondary bg-surface-highlight">
      <span>{tUi('showing_range_summary', { start: startItem, end: endItem, total: totalRows })}</span>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor="rows-per-page-assets-maintenance" className="whitespace-nowrap">{tUi('rows_per_page')}</label>
          <select
            id="rows-per-page-assets-maintenance"
            name="rowsPerPage"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer" disabled={effectivePage <= 0} onClick={() => onPageChange(Math.max(0, effectivePage - 1))}>{tUi('previous_page')}</button>
          <span className="px-1 whitespace-nowrap">{tUi('page_of_summary', { page: effectivePage + 1, total: pageCount })}</span>
          <button type="button" className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer" disabled={effectivePage >= pageCount - 1} onClick={() => onPageChange(Math.min(pageCount - 1, effectivePage + 1))}>{tUi('next_page')}</button>
        </div>
      </div>
    </div>
  );
}
