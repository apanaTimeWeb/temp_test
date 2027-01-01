'use client';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function SuperadminSystemHealthOverviewServicesPagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-3.5 border-t border-border bg-surface text-xs text-text-secondary">
      <div className="flex items-center gap-3">
        <span>
          {totalItems === 0
            ? 'Showing 0 services'
            : `Showing ${page * pageSize + 1} to ${Math.min((page + 1) * pageSize, totalItems)} of ${totalItems} services`}
        </span>
        <div className="flex items-center gap-1.5 ml-2">
          <span className="text-xs text-text-secondary">Rows:</span>
          <select id="sup-system-health-overview-services-pagina-page-size" name="sup-system-health-overview-services-pagina-page-size"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded-lg border border-border bg-input px-2 py-0.5 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold motion-safe:transition-all cursor-pointer"
          disabled={page === 0}
          onClick={() => onPageChange(Math.max(0, page - 1))}
        >
          <ChevronLeft size={14} />
          <span>Previous</span>
        </button>

        <div className="flex items-center gap-1">
          {Array.from({ length: totalPages }, (_, n) => n + 1).map((pageNum) => {
            const pageIdx = pageNum - 1;
            return (
              <button
                key={pageNum}
                type="button"
                onClick={() => onPageChange(pageIdx)}
                className={`w-7 h-7 rounded-lg text-xs font-semibold motion-safe:transition-all cursor-pointer ${
                  page === pageIdx ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
                }`}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-success bg-success-bg text-success-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold motion-safe:transition-all cursor-pointer"
          disabled={page + 1 >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
        >
          <span>Next</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
