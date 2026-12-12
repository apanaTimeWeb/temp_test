'use client';

interface DataGridPaginationFooterProps {
  currentPage: number;
  effectivePageSize: 10 | 25 | 50;
  totalRows: number;
  totalPages: number;
  showingLabel: string;
  ofLabel: string;
  previousLabel: string;
  nextLabel: string;
  onPageSizeChange: (size: 10 | 25 | 50) => void;
  onPreviousPage: () => void;
  onNextPage: () => void;
}

export function DataGridPaginationFooter({
  currentPage,
  effectivePageSize,
  totalRows,
  totalPages,
  showingLabel,
  ofLabel,
  previousLabel,
  nextLabel,
  onPageSizeChange,
  onPreviousPage,
  onNextPage,
}: DataGridPaginationFooterProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-caption text-text-secondary">
      <span>
        {showingLabel} {currentPage * effectivePageSize + 1}–{Math.min((currentPage + 1) * effectivePageSize, totalRows)} {ofLabel} {totalRows}
      </span>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <label htmlFor="admin-data-grid-page-size" className="text-xs text-text-secondary whitespace-nowrap">
            Rows per page:
          </label>
          <select
            id="admin-data-grid-page-size"
            value={effectivePageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value) as 10 | 25 | 50)}
            className="rounded border border-border bg-input px-2 py-1 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="min-h-9 rounded-md border border-border px-3 py-1.5 text-xs text-text-primary hover:bg-surface-hover disabled:cursor-not-allowed disabled:text-text-disabled" disabled={currentPage === 0} onClick={onPreviousPage}>{previousLabel}</button>
          <span className="text-xs text-text-secondary">Page {currentPage + 1} of {totalPages}</span>
          <button type="button" className="min-h-9 rounded-md border border-border px-3 py-1.5 text-xs text-text-primary hover:bg-surface-hover disabled:cursor-not-allowed disabled:text-text-disabled" disabled={currentPage >= totalPages - 1} onClick={onNextPage}>{nextLabel}</button>
        </div>
      </div>
    </div>
  );
}
