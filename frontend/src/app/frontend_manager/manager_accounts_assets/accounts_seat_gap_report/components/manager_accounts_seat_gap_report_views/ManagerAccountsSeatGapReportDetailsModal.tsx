'use client';
// RESPONSIBILITY: Accessible seat gap details modal with status toggle, retargeting trigger, and print action.
import { MANAGER_SEAT_GAP_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import { useManagerAccountsSeatGapReportDialogA11y } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/useManagerAccountsSeatGapReportDialogA11y';
import type { GapRow } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/types/ManagerAccountsSeatGapReportComponentTypes';
import { formatSeatGapDailyRate } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { AlertTriangle, Calendar, CheckCircle2, Clock, IndianRupee, Layers, Printer, Target, Wrench, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  isOpen: boolean;
  seat: GapRow | null;
  formatCurrency: (val: number) => string;
  onClose: () => void;
  onToggleStatus?: (seat: GapRow) => void;
  onRetargetLeads?: (seat: GapRow) => void;
  isUpdatingStatus?: boolean;
}

export function ManagerAccountsSeatGapReportDetailsModal({
  isOpen, seat, formatCurrency, onClose, onToggleStatus, onRetargetLeads, isUpdatingStatus = false,
}: Props) {
  const tUi = useTranslations('manager.manager_seat_gap_report.ui');
  useModalScrollLock(isOpen && Boolean(seat));
  const dialogRef = useManagerAccountsSeatGapReportDialogA11y(isOpen && Boolean(seat), onClose, isUpdatingStatus);

  if (!isOpen || !seat) return null;
  const isShiftRow = seat.totalCapacity !== undefined;
  const isCritical = isShiftRow ? (seat.overbookedCount ?? 0) > 0 : seat.gapDays > MANAGER_SEAT_GAP_LIMITS.HIGH_GAP_DAYS;
  const occupancyText = isShiftRow
    ? tUi('occupancy_ratio_label', { occupied: seat.occupiedSeats ?? 0, capacity: seat.totalCapacity ?? 0, pct: seat.occupancyPct ?? 0 })
    : displayValue(seat.lastOccupied);
  const gapMetricText = isShiftRow
    ? (seat.overbookedCount ?? 0) > 0
      ? tUi('overbooked_badge', { count: seat.overbookedCount ?? 0 })
      : tUi('vacant_seats_count', { count: seat.vacantSeats ?? Math.max(0, (seat.totalCapacity ?? 0) - (seat.occupiedSeats ?? 0)) })
    : tUi('consecutive_days_vacant', { count: seat.gapDays });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="seat-details-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-page/80"
      onClick={(e) => { if (e.target === e.currentTarget && !isUpdatingStatus) onClose(); }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-lg rounded-2xl border border-border bg-overlay p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${isCritical ? 'bg-danger-bg text-danger-text border-danger' : 'bg-warning-bg text-warning-text border-warning'}`}>
              <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-highlight border border-border text-text-secondary">
                  {tUi('details_seat_badge', { seatNo: seat.seatNo })}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-surface-highlight border border-border text-text-secondary uppercase font-semibold">
                  {displayValue(seat.shift)}
                </span>
              </div>
              <h2 id="seat-details-title" className="text-base font-bold text-text-primary mt-1 break-words">
                {tUi('details_title', { seatNo: seat.seatNo, floor: displayValue(seat.floor) })}
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={isUpdatingStatus}
            onClick={onClose}
            aria-label={tUi('close_dialog')}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-xl bg-surface-highlight border border-border">
          <span className="text-xs text-text-secondary font-medium">{tUi('occupancy_condition')}</span>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${seat.status === 'vacant' ? 'bg-warning-bg text-warning-text border-warning' : 'bg-danger-bg text-danger-text border-danger'}`}>
            {seat.status === 'vacant' ? (
              <><Clock size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('details_vacant_days', { count: seat.gapDays })}</span></>
            ) : (
              <><Wrench size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('details_maintenance_blocked')}</span></>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-text-secondary flex items-center gap-1.5 font-medium">
              <Calendar size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
              {tUi('last_occupied')}
            </span>
            <p className="font-semibold text-text-primary">{occupancyText}</p>
          </div>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-text-secondary flex items-center gap-1.5 font-medium">
              <Clock size={18} strokeWidth={2} className="text-warning-text shrink-0" aria-hidden="true" />
              {tUi('total_gap_duration')}
            </span>
            <p className={`font-semibold ${isCritical ? 'text-danger-text' : 'text-warning-text'}`}>
              {gapMetricText}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-text-secondary flex items-center gap-1.5 font-medium">
              <IndianRupee size={18} strokeWidth={2} className="text-danger-text shrink-0" aria-hidden="true" />
              {tUi('estimated_revenue_loss')}
            </span>
            <p className="font-semibold font-mono text-danger-text text-sm">{formatCurrency(seat.revenueLoss)}</p>
          </div>
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-text-secondary flex items-center gap-1.5 font-medium">
              <Layers size={18} strokeWidth={2} className="text-text-primary shrink-0" aria-hidden="true" />
              {tUi('branch_location')}
            </span>
            <p className="font-semibold text-text-primary">{displayValue(seat.floor)} · {displayValue(seat.shift)}</p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-primary-subtle border border-border space-y-1">
          <span className="text-xs font-semibold text-primary-text flex items-center gap-1.5">
            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
            {tUi('allocation_recommendation')}
          </span>
          <p className="text-xs text-text-secondary leading-relaxed">
            {tUi('allocation_recommendation_body', { rate: formatSeatGapDailyRate() })}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            <Printer size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('print_seat_audit')}</span>
          </button>

          <div className="flex items-center gap-2 justify-end flex-wrap">
            <button
              type="button"
              disabled={isUpdatingStatus}
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
            >
              {tUi('close')}
            </button>
            {seat.status === 'vacant' && onRetargetLeads && (
              <button
                type="button"
                onClick={() => { onClose(); onRetargetLeads(seat); }}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-primary-subtle text-primary-text text-xs font-semibold cursor-pointer hover:bg-surface-hover"
              >
                <Target size={18} strokeWidth={2} aria-hidden="true" />
                <span>{tUi('retarget_inquiries')}</span>
              </button>
            )}
            {onToggleStatus && seat.id && (
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => { onClose(); onToggleStatus(seat); }}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer border disabled:opacity-50 ${
                  seat.status === 'vacant'
                    ? 'border-warning bg-warning-bg text-warning-text'
                    : 'border-success bg-success-bg text-success-text'
                }`}
              >
                {seat.status === 'vacant' ? (
                  <><Wrench size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('send_to_maintenance')}</span></>
                ) : (
                  <><CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" /><span>{tUi('mark_as_vacant')}</span></>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerAccountsSeatGapReportDetailsModal;
