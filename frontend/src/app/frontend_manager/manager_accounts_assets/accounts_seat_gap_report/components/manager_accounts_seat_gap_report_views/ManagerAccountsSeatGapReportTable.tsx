'use client';
// RESPONSIBILITY: Accessible sortable, paginated seat-gap table with sticky header and mobile card-stack.
import { ManagerAccountsSeatGapReportEmptyState } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_empty_states/ManagerAccountsSeatGapReportEmptyState';
import { MANAGER_SEAT_GAP_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import type { GapRow, GapSortField } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { displayValue } from '@/lib/display_value';
import { formatKnownIsoCalendarDate } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Clock, Eye, Search, Target, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Dispatch, SetStateAction } from 'react';

export type { GapSortField };

interface Props {
  paginated: GapRow[];
  visibleCount: number;
  totalRows: number;
  startItem: number;
  endItem: number;
  effectivePage: number;
  pageCount: number;
  pageSize: number;
  setPage: Dispatch<SetStateAction<number>>;
  setPageSize: (size: number) => void;
  sortField: GapSortField | null;
  sortDirection: 'asc' | 'desc';
  onToggleSort: (field: GapSortField) => void;
  searchQuery: string;
  locale: string;
  formatCurrency: (v: number) => string;
  onViewSeat: (seat: GapRow) => void;
  onRetargetSeat: (seat: GapRow) => void;
  onToggleSeatStatus: (seat: GapRow) => void;
  isUpdatingStatus?: boolean;
  onResetFilters?: () => void;
}

export function ManagerAccountsSeatGapReportTable({
  paginated, visibleCount, totalRows, startItem, endItem, effectivePage, pageCount, pageSize,
  setPage, setPageSize, sortField, sortDirection, onToggleSort, searchQuery, locale,
  formatCurrency, onViewSeat, onRetargetSeat, onToggleSeatStatus, isUpdatingStatus = false, onResetFilters,
}: Props) {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');
  const shiftLabel = (shift: string) => {
    const s = shift.trim().toLowerCase();
    if (s === 'morning') return tUi('morning');
    if (s === 'afternoon') return tUi('afternoon');
    if (s === 'evening') return tUi('evening');
    if (s === 'full day') return tUi('full_day');
    if (s === 'night') return tUi('night');
    return displayValue(shift);
  };

  const renderSortTh = (field: GapSortField, label: string, align: 'left' | 'right' = 'left') => {
    const isActive = sortField === field;
    const nextDir = isActive && sortDirection === 'asc' ? tUi('sort_descending') : tUi('sort_ascending');
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`py-3 px-4 ${align === 'right' ? 'text-right' : 'text-left'}`}>
        <button
          type="button"
          onClick={() => onToggleSort(field)}
          aria-label={tUi('sort_by_aria', { label, direction: nextDir })}
          aria-pressed={isActive}
          className={`group inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded px-1 -mx-1 cursor-pointer ${align === 'right' ? 'ml-auto' : ''}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? <ArrowUp size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" /> : <ArrowDown size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
          ) : (
            <ArrowUpDown size={18} strokeWidth={2} className="text-text-secondary opacity-50 group-hover:opacity-100 shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  const badgeTone = (days: number) =>
    days > MANAGER_SEAT_GAP_LIMITS.HIGH_GAP_DAYS
      ? 'bg-danger-bg text-danger-text border border-danger'
      : days >= MANAGER_SEAT_GAP_LIMITS.MID_GAP_DAYS
        ? 'bg-warning-bg text-warning-text border border-warning'
        : 'bg-info-bg text-info-text border border-info';

  const renderOccupancyCell = (r: GapRow) => {
    if (r.totalCapacity !== undefined) {
      return displayValue(tUi('occupancy_ratio_label', { occupied: r.occupiedSeats ?? 0, capacity: r.totalCapacity, pct: r.occupancyPct ?? 0 }));
    }
    return displayValue(formatKnownIsoCalendarDate(r.lastOccupied, locale));
  };

  const renderGapBadge = (r: GapRow) => {
    if ((r.overbookedCount ?? 0) > 0) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-danger-bg text-danger-text border border-danger">
          {tUi('overbooked_badge', { count: r.overbookedCount ?? 0 })}
        </span>
      );
    }
    if (r.totalCapacity !== undefined) {
      const vacant = r.vacantSeats ?? Math.max(0, r.totalCapacity - (r.occupiedSeats ?? 0));
      return (
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${vacant > 0 ? 'bg-warning-bg text-warning-text border border-warning' : 'bg-success-bg text-success-text border border-success'}`}>
          {tUi('vacant_seats_count', { count: vacant })}
        </span>
      );
    }
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${badgeTone(r.gapDays)}`}>
        {tUi('days_count', { count: r.gapDays })}
      </span>
    );
  };

  const statusBadge = (status: GapRow['status']) =>
    status === 'vacant' ? (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-warning">
        <Clock size={18} strokeWidth={2} aria-hidden="true" />
        <span>{tUi('vacant')}</span>
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
        <Wrench size={18} strokeWidth={2} aria-hidden="true" />
        <span>{tUi('maintenance')}</span>
      </span>
    );

  const renderActions = (r: GapRow) => (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={() => onViewSeat(r)}
        aria-label={tUi('view_seat_aria', { seatNo: r.seatNo })}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-info-text hover:bg-info-bg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
      >
        <Eye size={18} strokeWidth={2} aria-hidden="true" />
      </button>
      {r.status === 'vacant' && (
        <button
          type="button"
          onClick={() => onRetargetSeat(r)}
          className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-subtle text-primary-text border border-border hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <Target size={18} strokeWidth={2} aria-hidden="true" />
          <span>{tUi('retarget_action')}</span>
        </button>
      )}
      <button
        type="button"
        disabled={!r.id || isUpdatingStatus}
        onClick={() => onToggleSeatStatus(r)}
        className={`inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
          r.status === 'vacant' ? 'bg-warning-bg text-warning-text border-warning' : 'bg-success-bg text-success-text border-success'
        }`}
      >
        {r.status === 'vacant' ? <><Wrench size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('service_action')}</span></> : <><CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('make_vacant_action')}</span></>}
      </button>
    </div>
  );

  if (visibleCount === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 shadow-card">
        <ManagerAccountsSeatGapReportEmptyState>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-highlight text-text-secondary">
            <Search size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-text-primary">
            {searchQuery ? tUi('no_matching_gap_seats') : tUi('no_gap_seats_found')}
          </p>
          {onResetFilters && searchQuery && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface-highlight px-4 text-xs font-semibold text-text-primary hover:bg-surface-hover"
            >
              {tUi('reset_filters')}
            </button>
          )}
        </ManagerAccountsSeatGapReportEmptyState>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="md:hidden divide-y divide-border p-3 space-y-3">
        {paginated.map((r) => (
          <article key={r.id ?? r.seatNo} className="rounded-xl border border-border bg-surface-highlight p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-bold font-mono text-sm text-text-primary">{displayValue(r.seatNo)}</p>
                <p className="text-xs text-text-secondary">{shiftLabel(r.shift)} • {displayValue(r.floor)}</p>
              </div>
              <span className="font-mono font-bold text-sm text-danger-text">{formatCurrency(r.revenueLoss)}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              {renderGapBadge(r)}
              {statusBadge(r.status)}
            </div>
            <p className="text-xs text-text-secondary">{tUi('last_occupied')}: {renderOccupancyCell(r)}</p>
            {renderActions(r)}
          </article>
        ))}
      </div>

      <div className="hidden md:block w-full overflow-x-auto max-h-[28rem] overflow-y-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-surface-highlight whitespace-nowrap">
            <tr className="border-b border-border text-xs uppercase text-text-secondary font-semibold">
              {renderSortTh('seatNo', tUi('seat_no'))}
              {renderSortTh('shift', tUi('shift'))}
              {renderSortTh('floor', tUi('floor'))}
              {renderSortTh('lastOccupied', tUi('last_occupied'))}
              {renderSortTh('gapDays', tUi('gap_days'), 'right')}
              {renderSortTh('revenueLoss', tUi('revenue_loss_inr'), 'right')}
              {renderSortTh('status', tUi('status'))}
              <th scope="col" className="text-right py-3 px-3">{tUi('action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginated.map((r) => (
              <tr key={r.id ?? r.seatNo} className="hover:bg-surface-hover h-14">
                <td className="py-3 px-3 font-bold text-text-primary text-xs font-mono whitespace-nowrap">{displayValue(r.seatNo)}</td>
                <td className="py-3 px-3 text-xs text-text-primary font-medium">{shiftLabel(r.shift)}</td>
                <td className="py-3 px-3 text-xs text-text-secondary">{displayValue(r.floor)}</td>
                <td className="py-3 px-3 text-xs text-text-secondary whitespace-nowrap">{renderOccupancyCell(r)}</td>
                <td className="py-3 px-3 text-right whitespace-nowrap">{renderGapBadge(r)}</td>
                <td className="py-3 px-3 text-right font-mono font-bold text-xs text-danger-text whitespace-nowrap">{formatCurrency(r.revenueLoss)}</td>
                <td className="py-3 px-3 whitespace-nowrap">{statusBadge(r.status)}</td>
                <td className="py-3 px-3 text-right whitespace-nowrap">{renderActions(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalRows > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-text-secondary bg-surface-highlight">
          <span>{tUi('showing_range_summary', { start: startItem, end: endItem, total: totalRows })}</span>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="rows-per-page-accounts-seat-gap" className="whitespace-nowrap">{tUi('rows_per_page')}</label>
              <select
                id="rows-per-page-accounts-seat-gap"
                name="rowsPerPage"
                value={pageSize}
                onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}
                className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus cursor-pointer"
              >
                <option value={10}>10</option><option value={25}>25</option><option value={50}>50</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer" disabled={effectivePage <= 0} onClick={() => setPage((c) => Math.max(0, c - 1))}>{tUi('previous_page')}</button>
              <span className="px-1 whitespace-nowrap">{tUi('page_of_summary', { page: effectivePage + 1, total: pageCount })}</span>
              <button type="button" className="min-h-11 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer" disabled={effectivePage >= pageCount - 1} onClick={() => setPage((c) => Math.min(pageCount - 1, c + 1))}>{tUi('next_page')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
