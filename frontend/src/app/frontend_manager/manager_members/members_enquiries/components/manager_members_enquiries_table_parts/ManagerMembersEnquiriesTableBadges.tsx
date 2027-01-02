'use client';

import type { ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { CheckCircle2, Clock, Flame, MapPin, Moon, Sun, Sunset, UserPlus, XCircle } from 'lucide-react';

export function ManagerMembersEnquiriesShiftBadge({
  shift,
  shiftLabels,
}: {
  shift: string;
  shiftLabels: Record<string, string>;
}) {
  const label = shiftLabels[shift] ?? shift;
  switch (shift) {
    case 'Morning':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
          <Sun size={12} className="text-warning-text" />
          {label}
        </span>
      );
    case 'Afternoon':
    case 'Evening':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-primary">
          <Sunset size={12} className="text-primary-text" />
          {label}
        </span>
      );
    case 'Night':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary-subtle text-primary-text border border-primary">
          <Moon size={12} className="text-primary-text" />
          {label}
        </span>
      );
    case 'Full Day':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-info-bg text-info border border-info">
          <Clock size={12} className="text-info" />
          {label}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-surface text-text-secondary border border-border">
          {label}
        </span>
      );
  }
}

export function ManagerMembersEnquiriesTablePagination({
  startItem,
  endItem,
  totalRows,
  pageSize,
  effectivePage,
  pageCount,
  onPageSizeChange,
  onPageChange,
}: {
  startItem: number;
  endItem: number;
  totalRows: number;
  pageSize: number;
  effectivePage: number;
  pageCount: number;
  onPageSizeChange: (nextSize: number) => void;
  onPageChange: (nextPage: number) => void;
}) {
  return (
    <div className="menq-table-footer flex flex-col sm:flex-row items-center justify-between gap-3 border-t px-4 py-3 text-sm text-text-secondary">
      <span>Showing {startItem}–{endItem} of {totalRows} results</span>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <label htmlFor="rows-per-page-members-enquiries" className="text-xs text-text-secondary whitespace-nowrap">Rows per page:</label>
          <select name="rows_per_page_members_enquiries"
            id="rows-per-page-members-enquiries"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="menq-dark-select rounded-lg border px-2 py-1 text-xs text-primary-text outline-none focus:border-primary cursor-pointer"
          >
            <option value={10} className="menq-dark-option">10</option>
            <option value={25} className="menq-dark-option">25</option>
            <option value={50} className="menq-dark-option">50</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="px-3 py-1.5 rounded-lg border border-primary bg-primary-subtle text-xs font-semibold text-primary-text hover:text-on-primary hover:bg-primary hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-all"
            disabled={effectivePage <= 0}
            onClick={() => onPageChange(Math.max(0, effectivePage - 1))}
          >
            Previous
          </button>
          <span className="text-xs text-text-secondary px-1 font-medium">Page {effectivePage + 1} of {pageCount}</span>
          <button
            type="button"
            className="px-3 py-1.5 rounded-lg border border-primary bg-primary-subtle text-xs font-semibold text-primary-text hover:text-on-primary hover:bg-primary hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-all"
            disabled={effectivePage >= pageCount - 1}
            onClick={() => onPageChange(Math.min(pageCount - 1, effectivePage + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export function ManagerMembersEnquiriesStatusBadge({
  status,
  statusLabels,
  lostReason,
}: {
  status: ManagerMembersEnquiriesEnquiryStatus;
  statusLabels: Record<ManagerMembersEnquiriesEnquiryStatus, string>;
  lostReason?: string;
}) {
  const label = statusLabels[status];
  switch (status) {
    case 'New':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-info-bg text-info border border-info">
          <UserPlus size={11} className="text-info" />
          {label}
        </span>
      );
    case 'Visited':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-warning-bg text-warning-text border border-warning">
          <MapPin size={11} className="text-warning-text" />
          {label}
        </span>
      );
    case 'Interested':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-primary-subtle text-primary-text border border-primary">
          <Flame size={11} className="text-primary-text" />
          {label}
        </span>
      );
    case 'Converted':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-success-bg text-success-text border border-success">
          <CheckCircle2 size={11} className="text-success-text" />
          {label}
        </span>
      );
    case 'Lost':
      return (
        <span
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-danger"
          title={lostReason ? `Lost Reason: ${lostReason}` : undefined}
        >
          <XCircle size={11} className="text-danger-text" />
          {label}
          {lostReason && (
            <span className="text-xs font-normal text-danger-text ml-1">
              ({lostReason.split('/')[0].trim()})
            </span>
          )}
        </span>
      );
  }
}
