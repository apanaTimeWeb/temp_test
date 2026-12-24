// RESPONSIBILITY: Leaf-local accessible pagination controls for system_audit_logs (no cross-module pagination import).
// FLOW: SuperadminAuditLogsOverviewPageClient -> SuperadminAuditLogsPagination -> page/pageSize callbacks

'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS } from '@/app/frontend_superadmin/superadmin_system/system_audit_logs/constants/SuperadminAuditLogsOverviewStaticConstants';

export interface SuperadminAuditLogsPaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  itemLabel?: string;
}

export default function SuperadminAuditLogsPagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  itemLabel = 'audit logs',
}: SuperadminAuditLogsPaginationProps) {
  const safePageSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(Math.max(0, totalItems) / safePageSize));
  const currentPage = Math.min(Math.max(0, page), totalPages - 1);
  const start = totalItems === 0 ? 0 : currentPage * safePageSize + 1;
  const end = totalItems === 0 ? 0 : Math.min((currentPage + 1) * safePageSize, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-live="polite" className="tabular-nums">
          {totalItems === 0
            ? `0 ${itemLabel}`
            : `Showing ${start}–${end} of ${totalItems} ${itemLabel}`}
        </span>
        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
            <span>Rows:</span>
            <select
              id="superadmin-audit-logs-pagination-page-size"
              name="pageSize"
              aria-label="Rows per page"
              value={safePageSize}
              onChange={(e) => onPageSizeChange(Number(e.currentTarget.value))}
              className="min-h-11 rounded-lg border border-border bg-input px-2 py-1 text-xs text-text-primary focus:outline-none focus:border-border-focus cursor-pointer"
            >
              {SUPERADMIN_AUDIT_LOGS_PAGE_SIZE_OPTIONS.map((size) => (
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
          aria-label="Previous page"
          className="min-h-11 inline-flex items-center gap-1 rounded-xl border border-primary bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-all motion-safe:active:scale-[0.98]"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          <span>Previous</span>
        </button>
        <span className="px-2 font-mono text-xs text-text-primary tabular-nums">
          {currentPage + 1} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages - 1, currentPage + 1))}
          disabled={currentPage + 1 >= totalPages}
          aria-label="Next page"
          className="min-h-11 inline-flex items-center gap-1 rounded-xl border border-primary bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary-text hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer motion-safe:transition-all motion-safe:active:scale-[0.98]"
        >
          <span>Next</span>
          <ChevronRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
